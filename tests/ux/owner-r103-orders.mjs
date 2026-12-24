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
/* ===== R103 acceptance — Nova's data, the switch at its DEFAULT (OFF) =====
   suppliers: أوميت 5.00 (real) + a test invoice R90-TEST-1 of the SAME supplier at 4.50, مورد النور 6.00, فارما (no purchase),
   test suppliers «مورد اختبار R90/R92», «R94-TEST», «R99-TEST» with R99-TEST-1..3 / R94-TEST-1 / R92-TEST-1 invoices. */
const R3 = {}; const T3 = /مورد اختبار|R9\d-TEST|R94-TEST|R99-TEST|TEST/;
const setShow = async on => { await ev(on ? `localStorage.setItem('novaShowTestV1','1'); return 1` : `localStorage.removeItem('novaShowTestV1'); return 1`); await inF(() => location.reload()); await sleep(4500); };
const txt3 = (sel) => inF(s => { const e = document.querySelector(s); return e ? e.innerText.replace(/\s+/g, ' ') : ''; }, sel);
await sec(0, 'K0-seed', async () => {
  await rTab('needs'); await sleep(800);
  const mk = (id, sup, inv, c, d, nm, key, qty, extra) => Object.assign({ id, at: DAY(d), date: DAY(d).slice(0, 10), supplier: sup, invoice: inv, lines: [{ name: nm || 'كونجيستال 10 حبة (JHCGHTYHRH)', key: key || '30002322', code: key || '30002322', qty: qty || 3, cost: c, invoiceCost: c }] }, extra || {});
  await seedReceipts([
    mk('K-A1', 'أوميت', 'INV-A1', 5.0, 20), mk('K-N1', 'مورد النور', 'INV-N1', 6.0, 10),
    mk('K-T0', 'أوميت', 'R90-TEST-1', 4.5, 1),
    mk('K-T1', 'مورد اختبار R90', 'T1-1', 1.5, 2), mk('K-T2', 'مورد اختبار R92', 'T2-1', 0.5, 2),
    mk('K-T3', 'R94-TEST', 'R94-TEST-1', 0.9, 3), mk('K-T4', 'R92-TEST', 'R92-TEST-1', 0.9, 3),
    mk('K-T5', 'R99-TEST', 'R99-TEST-3', 0.7, 1), mk('K-T6', 'R99-TEST', 'R99-TEST-2', 0.7, 2), mk('K-T7', 'R99-TEST', 'R99-TEST-1', 0.7, 3)
  ]);
  /* suppliers registry: the real ones + فارما with NO purchase of the item + the test names */
  await ev(`const k = 'nova-rx-suppliers-v1'; let L = []; try { L = JSON.parse(localStorage.getItem(k) || '[]'); } catch (e) {} if (!Array.isArray(L)) L = []; ['أوميت', 'مورد النور', 'فارما', 'مورد اختبار R90', 'مورد اختبار R92', 'R94-TEST', 'R99-TEST'].forEach((n, i) => { if (!L.find(x => String(x.name).trim() === n)) L.push({ id: 'k' + i, name: n }); }); localStorage.setItem(k, JSON.stringify(L)); return L.length`);
  /* drafts: 3 real ones (so the drafts window has to scroll) + 2 test ones (preparer R99-TEST / R94-TEST) */
  const dr = (id, by, nm, key, q, sup, d) => ({ version: 2, id, savedAt: DAY(d), by, ap: by, state: 'local-draft', itemCount: 1, totalQty: q, estimatedTotal: q * 5, grossTotal: q * 5, unknownCost: 0, suppliers: [sup], items: [{ key, code: key, name: nm, qty: q, supplier: sup, price: 5, discPct: 0, bonus: 0 }] });
  await ev(`localStorage.setItem('novaPurchaseDraftsV1', JSON.stringify(arg)); return 1`, [
    dr('k-d1', 'منى علي', 'كونجيستال 10 حبة', '30002322', 3, 'أوميت', 0.2), dr('k-d2', 'منى علي', 'باراسيتامول 1000مج 20حبة', '9970001', 4, 'مورد النور', 1), dr('k-d3', 'هاني', 'ريفانين باراسيتامول', '9970002', 5, 'فارما', 2),
    dr('k-d4', 'R99-TEST', 'كونجيستال 10 حبة', '30002322', 7, 'R99-TEST', 3), dr('k-d5', 'R94-TEST', 'باراسيتامول 1000مج 20حبة', '9970001', 2, 'R94-TEST', 4)]);
  /* purchase orders: one real one waiting + one test one (for the count on «استلام») */
  await ev(`const k = 'nova.purchase.orders'; let L = []; try { L = JSON.parse(localStorage.getItem(k) || '[]'); } catch (e) {} if (!Array.isArray(L)) L = []; L = L.filter(p => !/^K-PO/.test(String(p.id))); L.push({ id: 'K-PO-REAL', supplier: 'أوميت', state: 'sent', at: new Date().toISOString(), lines: [{ key: '30002322', code: '30002322', name: 'كونجيستال 10 حبة', qty: 2, cost: 5, received: 0 }] }, { id: 'K-PO-R99-TEST', supplier: 'R99-TEST', state: 'sent', at: new Date().toISOString(), lines: [{ key: '9970001', code: '9970001', name: 'باراسيتامول', qty: 1, cost: 1, received: 0 }] }); localStorage.setItem(k, JSON.stringify(L)); return L.length`);
  await ev(`localStorage.removeItem('novaShowTestV1'); return 1`);
  await inF(() => location.reload()); await sleep(5000); await rTab('needs'); await sleep(1500);
  atk(0, '0 setup: Nova\'s data is in place (real أوميت 5.00 + R90-TEST-1 at 4.50 on the same supplier, test suppliers R90/R92/R94/R99, five drafts, two orders)', true, 'seeded');
});
await sec(0, 'K1-drafts', async () => {
  await rTab('needs'); await sleep(800);
  await fclick('#tileDraftsBtn'); await sleep(1200);
  const g = () => inF(() => { const l = document.getElementById('draftsList'); const t = l ? l.querySelector('[data-testline]') : null; return { cards: l ? l.querySelectorAll('.needs-draft-card').length : 0, all: l ? l.innerText.replace(/\s+/g, ' ') : '', line: t ? t.innerText.replace(/\s+/g, ' ') : '', on: !!(l && l.querySelector('[data-testline-on]')), btn: t ? (t.querySelector('[data-show-test]') || {}).getAttribute ? t.querySelector('[data-show-test]').getAttribute('data-show-test') : '' : '', cnt: (document.getElementById('tileDraftsCount') || {}).innerText || '' }; });
  const a = await g(); M('drafts default', JSON.stringify(a)); await frShot('r103-drafts-default');
  atk(0, '1 drafts: only the 3 real drafts are listed by default (' + a.cards + ' cards), no R99/R94 text in them', a.cards === 3 && !/R99|R94/.test(a.all.replace(a.line, '')), a.all.slice(0, 200));
  atk(0, '1 the banner names the REAL hidden codes and their count: «' + a.line.slice(0, 120) + '»', /2 مسودة اختبار/.test(a.line) && /R99-TEST/.test(a.line) && /R94-TEST/.test(a.line) && !/R90/.test(a.line), a.line);
  await fclick('[data-show-test="1"]'); await sleep(900);
  const b = await g(); M('drafts ON', JSON.stringify(b)); await frShot('r103-drafts-on');
  atk(0, '1 ON: the 2 test drafts appear (' + b.cards + ' cards) and the line STAYS with a button «إخفاء الاختبار» (not gone)', b.cards === 5 && b.on && b.btn === '0' && /إخفاء الاختبار/.test(b.line), JSON.stringify(b));
  await fclick('[data-show-test="0"]'); await sleep(900);
  const c = await g();
  atk(0, '1 OFF again from the SAME place: back to 3 cards, the exclusion line is back', c.cards === 3 && !c.on && c.btn === '1', JSON.stringify(c));
  await fclick('#closeDraftsOk'); await sleep(500);
});
await sec(0, 'K1-history', async () => {
  await rTab('history'); await sleep(2200);
  const h = () => inF(() => { const r = document.querySelector('.pur-history-root') || document.body; const sm = r.querySelector('.pur-hist-sum'); const rowv = lbl => { const x = [...(sm ? sm.querySelectorAll('.row') : [])].find(e => e.innerText.indexOf(lbl) >= 0); return x ? x.querySelector('b').innerText.trim() : ''; }; const t = r.querySelector('[data-hist-testline]'); return { tot: sm ? sm.querySelector('.big b').innerText.replace(/[^0-9.]/g, '') : '', inv: rowv('الفواتير'), sup: rowv('الموردين'), all: r.innerText.replace(/\s+/g, ' '), line: t ? t.innerText.replace(/\s+/g, ' ') : '', on: !!r.querySelector('[data-hist-testline-on]'), btn: t && t.querySelector('[data-hist-showtest]') ? t.querySelector('[data-hist-showtest]').getAttribute('data-hist-showtest') : '' }; });
  const a = await h(); M('history default', JSON.stringify({ line: a.line, head: a.all.slice(0, 520) })); await frShot('r103-history-default');
  const rest = a.all.replace(a.line, '');
  atk(0, '1 history: no test invoice code or test supplier anywhere in the list by default', !/R99-TEST|R94-TEST|R92-TEST|R90-TEST|مورد اختبار/.test(rest), rest.slice(0, 300));
  M('history totals (visible set)', JSON.stringify([a.tot, a.inv, a.sup]));
  atk(0, '1 the totals are computed WITHOUT the test records: 33.00 ج.م · 2 فاتورة · 2 مورد (' + [a.tot, a.inv, a.sup].join(' / ') + ')', parseFloat(a.tot) === 33 && a.inv === '2' && a.sup === '2', JSON.stringify([a.tot, a.inv, a.sup]));
  atk(0, '1 the line names the real hidden invoice codes (R99-TEST-3, R90-TEST-1…) and says the totals exclude them', /R99-TEST-3/.test(a.line) && /R90-TEST-1/.test(a.line) && /من غيرها/.test(a.line), a.line);
  await fclick('[data-hist-showtest="1"]'); await sleep(1500);
  const b = await h(); M('history ON', JSON.stringify({ line: b.line }));
  atk(0, '1 ON: test invoices are listed, the line STAYS with «إخفاء الاختبار», totals follow (' + [b.tot, b.inv, b.sup].join(' / ') + ')', /R99-TEST-3/.test(b.all) && b.on && b.btn === '0' && parseFloat(b.tot) > 33 && Number(b.inv) > 2, JSON.stringify([b.on, b.btn, b.tot, b.inv, b.sup]));
  await frShot('r103-history-on');
  /* the ONE switch: the drafts counter changed without a reload */
  const cnt = await txt3('#tileDraftsCount'); M('drafts tile while ON', cnt);
  atk(0, '1 one synchronised state: the drafts tile counts the 5 drafts while the switch is ON (' + cnt + ')', /5/.test(cnt), cnt);
  await fclick('[data-hist-showtest="0"]'); await sleep(1500);
  const c = await h(); const cnt2 = await txt3('#tileDraftsCount');
  atk(0, '1 OFF from history: list clean again and the drafts tile is back to 3 (' + cnt2 + ')', !/R99-TEST-3/.test(c.all.replace(c.line, '')) && /3/.test(cnt2), cnt2);
});
await sec(0, 'K1-receive', async () => {
  await rTab('receive'); await sleep(2500);
  const lines = await rEv(() => { const l = document.querySelector('[data-rcv-testline]'); return l ? l.innerText.replace(/\s+/g, ' ') : ''; });
  M('receive page test line', lines);
  atk(0, '1 receive page: the exclusion line names real codes («' + lines.slice(0, 110) + '»)', /R99-TEST/.test(lines) || /R9\d-TEST/.test(lines), lines);
  await rcl4('[data-rcv="new"]'); await sleep(1800);
  const s = () => rEv(() => { const o = document.getElementById('rcvSup'); const n = document.getElementById('rcvSupTx'); return { opts: o ? [...o.options].map(x => x.textContent.trim()) : [], note: n && !n.hidden ? n.innerText.replace(/\s+/g, ' ') : '', btn: n && n.querySelector('[data-rcv-showtest]') ? n.querySelector('[data-rcv-showtest]').getAttribute('data-rcv-showtest') : '' }; });
  const a = await s(); M('receive supplier list default', JSON.stringify(a)); await frShot('r103-receive-sups');
  atk(0, '1 the receive SUPPLIER LIST has no test supplier by default: ' + a.opts.join(' | '), a.opts.length >= 3 && !a.opts.some(x => T3.test(x)), JSON.stringify(a.opts));
  atk(0, '1 and it says which ones are hidden, with a button: «' + a.note.slice(0, 100) + '»', /مورد اختبار مستبعد/.test(a.note) && /R94-TEST/.test(a.note) && a.btn === '1', JSON.stringify(a));
  await rcl4('#rcvSupTx [data-rcv-showtest]'); await sleep(900);
  const b = await s(); M('receive supplier list ON', JSON.stringify(b));
  atk(0, '1 ON: the test suppliers appear in the list, and the note STAYS with «إخفاء الاختبار»', b.opts.some(x => /مورد اختبار R90/.test(x)) && b.opts.some(x => /R99-TEST/.test(x)) && b.btn === '0', JSON.stringify(b));
  await rcl4('#rcvSupTx [data-rcv-showtest]'); await sleep(900);
  const c = await s();
  atk(0, '1 OFF from the SAME note (no lock / unlock): the list is clean again', !c.opts.some(x => T3.test(x)) && c.btn === '1', JSON.stringify(c));
  await rcl4('[data-rcv-close]'); await sleep(600);
});
await sec(0, 'K1-compare-sources', async () => {
  await rTab('needs'); await sleep(1200); await clearSearch();
  await typeSearch('كونجيستال 10'); await sleep(800);
  const dd = await ddRows(); const j = dd.find(r => /كونج(ي)?ستال 10/.test(r.name)); M('search row', JSON.stringify(j));
  const lb = await inF(() => { const o = [...document.querySelectorAll('#needsSearchDropdown .needs-dd-o')].find(x => /كونج(ي)?ستال 10/.test(x.querySelector('b').innerText)); return o ? ((o.querySelector('[data-dd-lb]') || {}).innerText || '').replace(/\s+/g, ' ') : ''; });
  atk(0, '1 search row «آخر شراء»: the newest REAL purchase (6.00 · مورد النور · INV-N1), never the test invoice of أوميت (4.50 / R90-TEST-1): «' + lb + '»', /6\.00/.test(lb) && /مورد النور/.test(lb) && !/4\.5|R90|اختبار/.test(lb), lb);
  await clearSearch(); await addFirst('كونجيستال 10'); await sleep(700);
  await rowBtn('كونجيستال 10', '[data-action=compare]'); await sleep(1500);
  const cm = await inF(() => { const d = document.getElementById('offers'); if (!d) return null; return { rows: [...d.querySelectorAll('[data-lc-row]')].map(r => r.innerText.replace(/\s+/g, ' ')), all: d.innerText.replace(/\s+/g, ' '), tx: ((d.querySelector('[data-lc-tx]') || {}).innerText || '').replace(/\s+/g, ' ') }; });
  M('compare', JSON.stringify(cm)); await frShot('r103-compare');
  atk(0, '1 compare/price sources: no test invoice anywhere in the rows (R90-TEST-1 gone), أوميت is 5.00 from INV-A1', !!cm && cm.rows.length === 2 && !cm.rows.some(r => /R90|TEST|اختبار/.test(r)) && cm.rows.some(r => /أوميت/.test(r) && /5\.00/.test(r) && /INV-A1/.test(r)), JSON.stringify(cm && cm.rows));
  atk(0, '1 the compare says which test records it leaves out, ALWAYS: «' + (cm && cm.tx).slice(0, 110) + '»', !!cm && /R90-TEST-1/.test(cm.tx) && /دايمًا/.test(cm.tx), cm && cm.tx);
  R3.cmpAll = cm && cm.all;
  await inF(() => { const d = document.getElementById('offers'); if (d && d.open) d.close(); }); await keepOnly('NOPE-NOTHING'); await sleep(400);
});
await sec(1, 'K2-twin-balance', async () => {
  await rTab('needs'); await sleep(1200); await clearSearch();
  const setStock = (a, b) => ev(`const L = (window.NOVA_DEMO && window.NOVA_DEMO.products || []).filter(p => /بانادول ادفانس 24/.test(p.name)); L.forEach((p, i) => { p.stock = arg[i] == null ? null : arg[i]; }); return L.length`, [a, b]);
  const rowsFor = async q => { await typeSearch(q); await sleep(800); return inF(() => [...document.querySelectorAll('#needsSearchDropdown .needs-dd-o')].filter(o => /[اأإآ]دفا?ن?س 24/.test(o.querySelector('b').innerText)).map(o => ({ n: o.querySelector('b').innerText.replace(/\s+/g, ' '), stk: ((o.querySelector('.needs-dd-stk') || {}).innerText || '').replace(/\s+/g, ' '), why: ((o.querySelector('[data-dd-stkwhy]') || {}).innerText || '').replace(/\s+/g, ' ') }))); };
  const n = await setStock(null, null); M('twin products', n);
  const u = await rowsFor('بانادول ادفانس 24'); M('order search, unknown', JSON.stringify(u));
  atk(1, '2 UNKNOWN balance (order search): it says «غير معروف», WHY and what makes it known: «' + (u[0] && u[0].why).slice(0, 150) + '»', u.length >= 1 && u.every(r => /غير معروف/.test(r.stk) && /السبب/.test(r.why) && /هيتعرف بعد جرد الصنف أو استلام فاتورة/.test(r.why)), JSON.stringify(u));
  await setStock(5, 3);
  const tn = await ev(`return (window.NOVA_DEMO.products || []).filter(p => /بانادول ادفانس 24/.test(p.name)).map(p => p.name)`); M('twin names', JSON.stringify(tn));
  const q2 = (tn[1] || tn[0]).replace(/\s*24.*$/, ' 24');
  const a = await rowsFor('بانادول ادفانس 24'); const b = await rowsFor(q2); M('order search A', JSON.stringify(a)); await frShot('r103-twin-order');
  const okSplit = r => /^8 = 5 \(.+ — (المخزون الحي|رصيد الكتالوج)\) \+ 3 \(.+ — (المخزون الحي|رصيد الكتالوج)\) — نفس الصنف بإملاءين$/.test(r.why);
  atk(1, '2 order search shows «8 = 5 (name — source) + 3 (name — source)» next to the number from either spelling: «' + (a[0] && a[0].why).slice(0, 170) + '»', a.length >= 1 && b.length >= 1 && a.concat(b).every(r => /8/.test(r.stk) && okSplit(r)), JSON.stringify([a, b]));
  atk(1, '2 the two parts are named with DIFFERENT spellings (hamza / no hamza) — nothing silent', a.every(r => { const m = /\((.+?) — .+?\) \+ 3 \((.+?) — /.exec(r.why) || []; return m[1] && m[2] && m[1] !== m[2]; }), JSON.stringify(a.map(r => r.why)));
  await clearSearch();
  /* the order TABLE row */
  await keepOnly('NOPE-NOTHING'); await setStock(5, 3); await addFirst('بانادول ادفانس 24'); await sleep(800);
  const t = await inF(() => { const tr = [...document.querySelectorAll('#rows tr[data-key]')].find(x => /بانادول/.test(x.innerText)); return tr ? { v: ((tr.querySelector('[data-stk-val]') || {}).innerText || '').trim(), why: ((tr.querySelector('[data-stk-why]') || {}).innerText || '').replace(/\s+/g, ' ') } : null; });
  M('table row twin', JSON.stringify(t)); await frShot('r103-twin-table');
  atk(1, '2 the order TABLE row: 8 with the same explained split («' + (t && t.why).slice(0, 120) + '»)', !!t && t.v === '8' && /^8 = 5 \(/.test(t.why) && /\+ 3 \(/.test(t.why), JSON.stringify(t));
  await setStock(null, null); await keepOnly('NOPE-NOTHING'); await addFirst('بانادول ادفانس 24'); await sleep(800);
  const t2 = await inF(() => { const tr = [...document.querySelectorAll('#rows tr[data-key]')].find(x => /بانادول/.test(x.innerText)); return tr ? { v: ((tr.querySelector('[data-stk-val]') || {}).innerText || '').trim(), why: ((tr.querySelector('[data-stk-why]') || {}).innerText || '').replace(/\s+/g, ' ') } : null; });
  atk(1, '2 table row unknown: «غير معروف» + reason + what fixes it («' + (t2 && t2.why).slice(0, 120) + '»)', !!t2 && t2.v === 'غير معروف' && /السبب/.test(t2.why) && /هيتعرف بعد جرد/.test(t2.why), JSON.stringify(t2));
  await keepOnly('NOPE-NOTHING');
  /* the receive search, from either spelling */
  await rTab('receive'); await sleep(1500);
  const rtype = async q => { await rcl4('#rcvScan'); await page.keyboard.press('Control+a'); await page.keyboard.type(q, { delay: 25 }); await sleep(1100); return rEv(() => [...document.querySelectorAll('#rcvScanSug button')].map(b => ({ n: ((b.querySelector('.rcv-sug-n') || {}).innerText || '').replace(/\s+/g, ' '), meta: ((b.querySelector('[data-rs-meta]') || {}).innerText || '').replace(/\s+/g, ' ') })).filter(x => /[اأإآ]دفا?ن?س 24/.test(x.n))); };
  await rEv(() => { const L = (window.NOVA_DEMO.products || []).filter(p => /بانادول ادفانس 24/.test(p.name)); L.forEach((p, i) => { p.stock = i === 0 ? 5 : 3; }); });
  const ra = await rtype('بانادول ادفانس 24'), rb = await rtype(q2); M('receive A', JSON.stringify(ra)); await frShot('r103-twin-receive');
  atk(1, '2 receive search: the same «الرصيد 8 = 5 (…) + 3 (…)» from either spelling', ra.length >= 1 && rb.length >= 1 && ra.concat(rb).every(r => /الرصيد 8 = 5 \(.+ — المخزون\) \+ 3 \(.+ — المخزون\) — نفس الصنف بإملاءين/.test(r.meta)), JSON.stringify([ra, rb]));
  await rEv(() => { (window.NOVA_DEMO.products || []).filter(p => /بانادول ادفانس 24/.test(p.name)).forEach(p => { p.stock = null; }); });
  const rc = await rtype('بانادول ادفانس 24'); M('receive unknown', JSON.stringify(rc));
  atk(1, '2 receive search unknown: reason + the fix, no aggregate number', rc.length >= 1 && rc.every(r => /الرصيد غير معروف — السبب/.test(r.meta) && /هيتعرف بعد جرد الصنف أو استلام فاتورة/.test(r.meta)), JSON.stringify(rc));
  await page.keyboard.press('Escape'); await sleep(300);
  await rEv(() => { const s = document.getElementById('rcvScan'); if (s) { s.value = ''; s.dispatchEvent(new Event('input', { bubbles: true })); } });
});
await sec(2, 'K3-compare-savings', async () => {
  await rTab('needs'); await sleep(1200); await clearSearch();
  await keepOnly('NOPE-NOTHING'); await addFirst('كونجيستال 10'); await sleep(700);
  for (let k = 0; k < 3; k++) await rowBtn('كونجيستال 10', '[data-action=qty-inc]');
  await rowBtn('كونجيستال 10', '[data-action=compare]'); await sleep(1500);
  const cm = await inF(() => { const d = document.getElementById('offers'); if (!d || !d.open) return null; const np = d.querySelector('[data-lc-np-row="فارما"]'); return { save: ((d.querySelector('[data-lc-save]') || {}).innerText || '').replace(/\s+/g, ' '), deltas: [...d.querySelectorAll('[data-lc-row]')].map(r => r.getAttribute('data-lc-row') + ': ' + (((r.querySelector('[data-lc-delta]') || {}).innerText) || '').replace(/\s+/g, ' ')), rows: [...d.querySelectorAll('[data-lc-row]')].map(r => r.getAttribute('data-lc-row')), best: ((d.querySelector('tr.best') || {}).getAttribute ? (d.querySelector('tr.best') || { getAttribute: () => '' }).getAttribute('data-lc-row') : ''), np: np ? { t: np.innerText.replace(/\s+/g, ' '), unk: !!np.querySelector('[data-lc-unk]'), why: ((np.querySelector('[data-lc-why]') || {}).innerText || '').replace(/\s+/g, ' '), btns: [...np.querySelectorAll('button')].map(b => b.innerText.trim()) } : null, all: d.innerText.replace(/\s+/g, ' ') }; });
  M('compare', JSON.stringify(cm)); await frShot('r103-compare-save');
  atk(2, '3 the compare states the SAVING in money and percent against the next cheapest known price: «' + (cm && cm.save).slice(0, 170) + '»', !!cm && /التوفير: أوميت \(5\.00\) أوفر من مورد النور \(6\.00\) بـ 1\.00 ج\.م للعلبة = 16\.7%/.test(cm.save) && /على 5 علبة|على \d+ علبة/.test(cm.save), cm && cm.save);
  atk(2, '3 each priced row shows its gap in money + percent: ' + JSON.stringify(cm && cm.deltas), !!cm && cm.deltas.some(d => /^أوميت: أرخص من مورد النور بـ 1\.00 ج\.م للعلبة \(16\.7%\)/.test(d)) && cm.deltas.some(d => /^مورد النور: أغلى من الأرخص بـ 1\.00 ج\.م للعلبة \(20%\)/.test(d)), JSON.stringify(cm && cm.deltas));
  atk(2, '3 «فارما» (no purchase) is NOT a priced row, is not cheapest, shows «سعر غير معروف» with the reason', !!cm && !cm.rows.includes('فارما') && cm.best === 'أوميت' && !!cm.np && cm.np.unk && /السبب: مفيش فاتورة استلام محفوظة/.test(cm.np.why) && !/0\.00|٠/.test(cm.np.t), JSON.stringify(cm && cm.np));
  atk(2, '3 …and the next action is on the row: «اطلب سعر» + «سجّل سعر (استلام)»', !!cm && !!cm.np && cm.np.btns.includes('اطلب سعر') && cm.np.btns.some(b => /سجّل سعر/.test(b)), JSON.stringify(cm && cm.np && cm.np.btns));
  /* whole rows at rest: every no-price row is either fully inside the window body or fully below it (never half) */
  const geo = await inF(() => { const d = document.getElementById('offers'); const b = d.querySelector('.dialog-body') || d; const br = b.getBoundingClientRect(); const dr = d.getBoundingClientRect(); const rows = [...d.querySelectorAll('[data-lc-np-row], [data-lc-row]')].map(r => { const q = r.getBoundingClientRect(); return q.bottom <= br.bottom + 1 && q.top >= br.top - 1 ? 'whole' : q.top >= br.bottom - 1 ? 'below' : 'PARTIAL'; }); const btns = [...d.querySelectorAll('.lc-np-acts button')].map(x => { const q = x.getBoundingClientRect(); return q.bottom <= br.bottom + 1 ? 'whole' : q.top >= br.bottom - 1 ? 'below' : 'PARTIAL'; }); return { rows, btns, st: b.scrollTop, sh: b.scrollHeight, ch: b.clientHeight, dh: Math.round(dr.height) }; });
  M('compare window geometry', JSON.stringify(geo));
  atk(2, '3 compare window at rest: no half-cut row or button (rows ' + geo.rows.join('/') + ', buttons ' + geo.btns.join('/') + ')', !geo.rows.includes('PARTIAL') && !geo.btns.includes('PARTIAL'), JSON.stringify(geo));
  /* ask-price goes through the preview */
  await inF(() => { window.__lastWa = null; window.open = u => { window.__opened = String(u); return null; }; });
  await fclick('[data-lc-askprice="فارما"]'); await sleep(900);
  const pv = await inF(() => { const d = document.getElementById('msgPreviewDlg'); return { open: !!(d && d.open), text: d ? (d.querySelector('[data-pv-text]') || {}).textContent : '', sent: window.__lastWa ? window.__lastWa.text : null }; });
  atk(2, '3 «اطلب سعر» opens the message preview first (nothing sent yet): «' + String(pv.text).slice(0, 90) + '»', pv.open && /كونجيستال/.test(pv.text) && pv.sent === null, JSON.stringify(pv));
  await fclick('[data-pv-ok]'); await sleep(700);
  const sent = await inF(() => window.__lastWa ? window.__lastWa.text : null);
  atk(2, '3 …and what leaves is exactly the previewed text', sent === pv.text, String(sent).slice(0, 120));
  await inF(() => { const d = document.getElementById('offers'); if (d && d.open) d.close(); });
  await keepOnly('NOPE-NOTHING');
});
await sec(5, 'K4-preview-before-send', async () => {
  await rTab('needs'); await sleep(1000); await keepOnly('NOPE-NOTHING'); await addFirst('كونجيستال 10'); await sleep(900);
  await fclick('#tileDraftsBtn'); await sleep(1200);
  const st = await inF(() => { const c = document.querySelector('.needs-draft-card[data-draft-idx="0"]'); return { stale: !!(c && c.querySelector('[data-draft-stale]')), blocked: c ? [...c.querySelectorAll('[data-stale-blocked]')].map(b => b.innerText.trim()) : [] }; });
  M('stale card 0', JSON.stringify(st));
  atk(5, '6 (decision f) the stale draft blocks print and export too, not only send/copy: ' + JSON.stringify(st.blocked), st.stale && ['اطبع', 'تصدير', 'نسخ'].every(x => st.blocked.includes(x)), JSON.stringify(st));
  await inF(() => { window.__lastWa = null; window.__lastCopy = null; window.open = u => { window.__opened = String(u); return null; }; });
  const wa = await inF(() => { const b = document.querySelector('[data-draft-wa="1"]'); return b ? { dis: b.disabled } : null; });
  M('card 1 wa button', JSON.stringify(wa));
  await fclick('[data-draft-copy="1"]'); await sleep(900);
  const p1 = await inF(() => { const d = document.getElementById('msgPreviewDlg'); const r = d && d.querySelector('[data-pv-text]'); return { open: !!(d && d.open), text: r ? r.textContent : '', copied: window.__lastCopy, prices: d ? d.querySelector('#pvPrices').checked : null, ok: d ? d.querySelector('[data-pv-ok]').innerText : '' }; });
  M('preview (copy, prices ON)', JSON.stringify(p1)); await frShot('r103-preview-on');
  atk(5, '6 «نسخ» opens a preview with the WHOLE message before anything is copied (copied=' + p1.copied + ')', p1.open && p1.copied === null && /باراسيتامول/.test(p1.text) && /ج\.م|5\.00/.test(p1.text) && p1.prices === true, JSON.stringify(p1));
  await fclick('[data-pv-ok]'); await sleep(700);
  const c1 = await inF(() => window.__lastCopy);
  atk(5, '6 the copied text equals the preview CHARACTER FOR CHARACTER (prices ON)', c1 === p1.text && c1.length > 20, JSON.stringify([c1, p1.text]).slice(0, 300));
  /* prices OFF inside the preview */
  await inF(() => { window.__lastCopy = null; });
  await fclick('[data-draft-copy="1"]'); await sleep(900);
  await fclick('#pvPrices'); await sleep(500);
  const p2 = await inF(() => { const d = document.getElementById('msgPreviewDlg'); return { open: !!(d && d.open), text: d.querySelector('[data-pv-text]').textContent, prices: d.querySelector('#pvPrices').checked }; });
  M('preview (prices OFF)', JSON.stringify(p2)); await frShot('r103-preview-off');
  atk(5, '6 prices OFF inside the preview: the preview has no price / total / effective', p2.open && p2.prices === false && /باراسيتامول/.test(p2.text) && !/ج\.م|سعر|صافي|فعلي|\d+\.\d\d/.test(p2.text), p2.text);
  await fclick('[data-pv-ok]'); await sleep(700);
  const c2 = await inF(() => window.__lastCopy);
  atk(5, '6 the ACTUAL copied text (read from the copy call) equals the preview, without prices', c2 === p2.text, JSON.stringify([c2, p2.text]).slice(0, 300));
  /* WhatsApp from the list, prices still OFF */
  await inF(() => { window.__lastWa = null; });
  const wb = await inF(() => { const b = document.querySelector('[data-draft-wa="1"]'); return b ? !b.disabled : false; });
  if (wb) {
    await fclick('[data-draft-wa="1"]'); await sleep(900);
    const p3 = await inF(() => { const d = document.getElementById('msgPreviewDlg'); return { open: !!(d && d.open), text: d.querySelector('[data-pv-text]').textContent, to: d.querySelector('[data-pv-to]').textContent, sent: window.__lastWa ? 1 : null }; });
    atk(5, '6 WhatsApp from the list: preview first (nothing sent, «' + p3.to.slice(0, 60) + '»)', p3.open && p3.sent === null && /باراسيتامول/.test(p3.text), JSON.stringify(p3));
    await fclick('[data-pv-ok]'); await sleep(700);
    const w3 = await inF(() => window.__lastWa);
    atk(5, '6 the ACTUAL WhatsApp text (read from the share call) equals the preview, no prices', !!w3 && w3.text === p3.text && !/ج\.م|\d+\.\d\d/.test(w3.text), JSON.stringify(w3).slice(0, 260));
  } else atk(5, '6 WhatsApp button on card 1 is disabled (no saved number) — the generic share is used from the dialog instead', true, 'disabled');
  /* turn the prices back ON (the switch is shared) */
  await fclick('[data-draft-copy="1"]'); await sleep(700); await fclick('#pvPrices'); await sleep(300); await fclick('[data-pv-cancel]'); await sleep(400);
  const pOn = await inF(() => { const c = document.getElementById('waShowPrices'); return c ? c.checked : null; });
  atk(5, '6 closing the preview without sending sends nothing and the prices switch is back ON (' + pOn + ')', pOn !== false && (await inF(() => window.__lastCopy)) === c2, String(pOn));
  await fclick('#closeDraftsOk'); await sleep(500);
});
await sec(3, 'K5-clipping', async () => {
  await rTab('needs'); await sleep(1000);
  const part = () => inF(() => { const dlg = document.getElementById('draftsDialog'); const body = dlg.querySelector('.dialog-body'); const br = body.getBoundingClientRect(); const els = [...body.querySelectorAll('.needs-draft-card, .needs-draft-card button, .needs-draft-card .needs-draft-top, .needs-draft-card .needs-draft-names')]; const bad = els.filter(e => { const r = e.getBoundingClientRect(); return r.height > 0 && r.top < br.bottom - 1 && r.bottom > br.bottom + 1; }).map(e => (e.className || e.tagName) + '@' + Math.round(e.getBoundingClientRect().bottom - br.bottom)); const cards = [...body.querySelectorAll('.needs-draft-card')].map(c => { const r = c.getBoundingClientRect(); return r.bottom <= br.bottom + 1 ? 'whole' : r.top >= br.bottom - 1 ? 'hidden' : 'PARTIAL'; }); const cue = document.getElementById('draftsMore'); return { bad, cards, st: body.scrollTop, sh: body.scrollHeight, ch: body.clientHeight, cue: cue && !cue.hidden ? cue.innerText : '', dlgB: Math.round(dlg.getBoundingClientRect().bottom), vh: innerHeight }; });
  /* 3 real drafts + 2 test ones; ON gives 5 cards so that the window MUST scroll */
  await keepOnly('NOPE-NOTHING'); await sleep(500);
  await fclick('#tileDraftsBtn'); await sleep(1500);
  const a = await part(); M('drafts window default', JSON.stringify(a)); await frShot('r103-clip-drafts-default');
  atk(3, '4 drafts window, default state: no card / button is half-cut at the bottom edge: ' + JSON.stringify(a.cards) + ' bad=' + JSON.stringify(a.bad), a.bad.length === 0 && !a.cards.includes('PARTIAL'), JSON.stringify(a));
  atk(3, '4 …and when cards wait below, a line says how many (cue: «' + a.cue + '»)', a.cards.every(c => c === 'whole') ? true : /فيه \d+ مسودة كمان/.test(a.cue), JSON.stringify(a));
  await fclick('[data-show-test="1"]'); await sleep(1500);
  const b = await part(); M('drafts window ON (5 cards)', JSON.stringify(b)); await frShot('r103-clip-drafts-on');
  atk(3, '4 ON (5 cards, must scroll): still no half-cut card at rest: ' + JSON.stringify(b.cards), b.bad.length === 0 && !b.cards.includes('PARTIAL'), JSON.stringify(b));
  atk(3, '4 ON: there is a clear cue that more drafts wait below: «' + b.cue + '»', b.cards.every(c => c === 'whole') || /فيه \d+ مسودة كمان/.test(b.cue), JSON.stringify(b));
  /* scroll to the end with the real wheel: the last card ends whole above the footer */
  const bx = await frm('#draftsDialog .dialog-body'); if (bx) { await page.mouse.move(bx[0] + bx[2] / 2, bx[1] + bx[3] / 2); for (let k = 0; k < 6; k++) await page.mouse.wheel(0, 500); await sleep(500); }
  const e = await part(); M('drafts window scrolled to the end', JSON.stringify(e)); await frShot('r103-clip-drafts-end');
  atk(3, '4 scrolled to the end: the last card is whole and the cue is gone', e.cards[e.cards.length - 1] === 'whole' && e.bad.length === 0 && !e.cue, JSON.stringify(e));
  await fclick('[data-show-test="0"]'); await sleep(900); await fclick('#closeDraftsOk'); await sleep(500);
  /* the receive search list: rows are whole at rest */
  await rTab('receive'); await sleep(1800);
  const rp = async q => { await rcl4('#rcvScan'); await page.keyboard.press('Control+a'); await page.keyboard.type(q, { delay: 25 }); await sleep(1300); return rEv(() => { const s = document.getElementById('rcvScanSug'); if (!s) return null; const sr = s.getBoundingClientRect(); const hh = s.querySelector('.nx-hint'), vis = hh ? hh.getBoundingClientRect().top : sr.bottom; const rows = [...s.querySelectorAll('button')].map(b => { const r = b.getBoundingClientRect(); return r.bottom <= vis + 1 && r.top >= sr.top - 1 ? 'whole' : r.top >= vis - 1 ? 'hidden' : 'PARTIAL'; }); return { rows, n: rows.length, st: s.scrollTop, sh: s.scrollHeight, ch: s.clientHeight, hint: ((s.querySelector('.rcv-sug-hint,.rcv-hint,[data-rs-hint]') || {}).innerText || '').replace(/\s+/g, ' ').slice(0, 80) }; }); };
  for (const q of ['بانادول', 'كونجي', 'باراسيتامول']) { const r = await rp(q); M('receive list ' + q, JSON.stringify(r)); if (r && r.n >= 3) { await frShot('r103-clip-receive-' + q.length); atk(3, '4 receive search «' + q + '» (' + r.n + ' rows): no row is half-cut at rest ' + JSON.stringify(r.rows), !r.rows.includes('PARTIAL'), JSON.stringify(r)); } else atk(3, '4 receive search «' + q + '» has few rows (' + (r && r.n) + ') — nothing to clip', !!r, JSON.stringify(r)); }
  await page.keyboard.press('Escape'); await sleep(300);
  await rEv(() => { const s = document.getElementById('rcvScan'); if (s) { s.value = ''; s.dispatchEvent(new Event('input', { bubbles: true })); } });
});
await sec(4, 'K6-first-load-version', async () => {
  const bar0 = async () => page.evaluate(() => { const b = document.getElementById('novaUpdBar'); if (!b) return null; const r = b.getBoundingClientRect(); const top = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return { txt: b.innerText.replace(/\s+/g, ' '), stale: b.getAttribute('data-nx-stale'), vis: r.width > 100 && r.height > 20, onTop: !!top && (top === b || b.contains(top)), btn: !!b.querySelector('button'), r: [Math.round(r.left), Math.round(r.top), Math.round(r.width), Math.round(r.height)] }; });
  await page.evaluate(() => { const b = document.getElementById('novaUpdBar'); if (b) b.remove(); window.__nxStaleCheck && window.__nxStaleCheck(); }); await sleep(1500);
  const none = await bar0();
  atk(4, '5 up-to-date build: no update bar is shown (' + JSON.stringify(none) + ')', none === null, JSON.stringify(none));
  /* a newer deploy exists on the server: index.html now points at a different app asset */
  await page.evaluate(() => { window.__realFetch = window.fetch; window.fetch = function (u, o) { const p = window.__realFetch.apply(this, arguments); if (String(u).split('?')[0] !== '/index.html') return p; return p.then(r => r.text().then(t => new Response(t.replace(/app-605-ux-round\.[a-z0-9]+\.js/, 'app-605-ux-round.0123456789.js'), { status: 200, headers: { 'content-type': 'text/html' } }))); }; });
  await page.evaluate(() => { window.__nxStaleCheck && window.__nxStaleCheck(); }); await sleep(2000);
  const bar = await bar0(); M('stale bar', JSON.stringify(bar)); await frShot('r103-stale-bar');
  atk(4, '5 a newer build on the server → a clear bar says this screen is on an OLDER build: «' + (bar && bar.txt) + '»', !!bar && bar.stale === '1' && /نسخة أقدم/.test(bar.txt) && bar.btn && /حدّث دلوقتي/.test(bar.txt) && bar.vis, JSON.stringify(bar));
  atk(4, '5 …and it is ABOVE the Orders screen (a click at its centre hits the bar), not hidden under it', !!bar && bar.onTop, JSON.stringify(bar));
  await page.evaluate(() => { window.fetch = window.__realFetch || window.fetch; const b = document.getElementById('novaUpdBar'); if (b) b.remove(); });
});
await sec(4, 'K7-waiting-count-and-tab', async () => {
  await rTab('needs'); await sleep(1200);
  const w = await inF(() => { const b = document.querySelector('[data-shell-cnt]'); const act = document.querySelector('[data-shell-tab].active'); return { cnt: b && !b.hidden ? b.innerText.trim() : '', aria: b ? b.closest('button').getAttribute('aria-label') : '', active: act ? act.dataset.shellTab : '', needsVisible: !!(document.getElementById('needsSearchInput') && document.getElementById('needsSearchInput').getClientRects().length) }; });
  M('waiting badge', JSON.stringify(w));
  atk(4, '(decision e) «استلام» carries the COUNT of waiting orders (1 real; the test order is not counted): ' + JSON.stringify(w), w.cnt === '1' && /1/.test(w.aria) && w.active === 'needs' && w.needsVisible, JSON.stringify(w));
  const t0 = Date.now(); await page.evaluate(() => { const f = document.getElementById('novaPurFrame'); window.__fr = f ? f.contentWindow.location.hash : ''; });
  const m = await page.evaluate(() => { const s = (document.querySelector('script[src*="app-562"]') || {}).src; return s || ''; });
  const src = await page.evaluate(async u => u ? (await (await fetch(u)).text()) : '', m);
  atk(4, '(decision e) the phone «الطلبيات» entry never switches the tab silently: no «#receive» deep link, it says «استلام مستني» instead', !!src && !/'#receive'/.test(src) && /استلام مستني/.test(src), String(src.length));
});
console.log('console errors:', JSON.stringify(errors.slice(0, 3)));
const bad = A.flat().filter(x => !x).length; console.log(bad ? `FAIL ${bad}` : 'ALL PASS ' + A.flat().length); await browser.close(); process.exit(bad ? 1 : 0);
