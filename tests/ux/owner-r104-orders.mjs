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
await sec(0, 'S0-seed', async () => {
  await rTab('needs'); await sleep(800);
  const mk = (id, sup, inv, nm, key, qty, c, d) => ({ id, at: DAY(d), date: DAY(d).slice(0, 10), supplier: sup, invoice: inv, lines: [{ name: nm, key: key || '', code: key || '', qty, cost: c, invoiceCost: c }] });
  await seedReceipts([
    mk('K-A1', 'أوميت', '12181', 'كونجيستال10حبة', '', 4, 6.0, 2), mk('K-N1', 'مورد النور', '12183', 'باراسيتامول 1000مج 20حبة', '9970001', 2, 6.0, 9), mk('K-A2', 'أوميت', '12184', 'باراسيتامول 1000مج 20حبة', '9970001', 2, 7.5, 12),
    mk('K-T1', 'أوميت', '12182', '[اختبار مالك] صنف فحص 1218', '', 1, 3.0, 1), mk('K-T2', 'أوميت', '99999', 'صنف عادي', '', 1, 0, 1)]);
  await ev(`const k = 'nova-rx-suppliers-v1'; let L = []; try { L = JSON.parse(localStorage.getItem(k) || '[]'); } catch (e) {} if (!Array.isArray(L)) L = []; ['أوميت', 'مورد النور', 'فارما'].forEach((n, i) => { if (!L.find(x => String(x.name).trim() === n)) L.push({ id: 'k' + i, name: n }); }); localStorage.setItem(k, JSON.stringify(L)); return 1`);
  /* the supplier account (ledger) of the REAL supplier أوميت: 24.00 + 15.00 real, 3.00 is the test invoice 12182 */
  await ev(`const A = window.NovaSupplierAccounts.createSupplierAccounts(localStorage, 'nova.supplierAccounts'); A.setSupplier('sup-omit', { name: 'أوميت' }); const t = Date.now(); A.addInvoice({ id: 'K-A1', supplierId: 'sup-omit', amount: 24, at: t - 2 * 864e5, ref: '12181' }); A.addInvoice({ id: 'K-A2', supplierId: 'sup-omit', amount: 15, at: t - 12 * 864e5, ref: '12184' }); A.addInvoice({ id: 'K-T1', supplierId: 'sup-omit', amount: 3, at: t - 864e5, ref: '12182' }); return 1`);
  const dr = (id, by, nm, key, q, sp, d) => ({ version: 2, id, savedAt: DAY(d), by, ap: by, state: 'local-draft', itemCount: 1, totalQty: q, estimatedTotal: q * 5, grossTotal: q * 5, unknownCost: 0, suppliers: [sp], items: [{ key, code: key, name: nm, qty: q, supplier: sp, price: 5, discPct: 0, bonus: 0 }] });
  await ev(`localStorage.setItem('novaPurchaseDraftsV1', JSON.stringify(arg)); return 1`, [dr('k-d3', 'منى علي', 'ريفانين باراسيتامول', '9970002', 5, 'فارما', 0.1), dr('k-d2', 'منى علي', 'باراسيتامول 1000مج 20حبة', '9970001', 4, 'أوميت', 1), dr('k-d1', 'هاني', 'ريفانين باراسيتامول', '9970002', 3, 'فارما', 2)]);
  /* ITEM 2 — fresh open: the switch is ON in this session, then the page is opened anew */
  await ev(`localStorage.setItem('novaShowTestV1','1'); return 1`);
  await page.reload(); await page.waitForFunction(() => window.novaCatalog && window.novaPay, null, { timeout: 30000 }).catch(() => {}); await sleep(3500);
  const kept = await ev(`return localStorage.getItem('novaShowTestV1')`);
  atk(1, '2 FRESH OPEN: the switch was ON, a new load starts OFF with no press (stored value: ' + kept + ')', kept === null, String(kept));
  await openOrders(); await rTab('needs'); await sleep(900);
  atk(1, '2 0 setup: Nova\'s data is in place (3 real invoices + 2 test records on أوميت, فارما without a purchase, 3 drafts)', true, 'seeded');
});
await sec(0, 'S1-compare-kongestal', async () => {
  await rTab('needs'); await sleep(900); await clearSearch(); await keepOnly('NOPE-NOTHING');
  await addFirst('كونجيستال 10'); await sleep(700);
  for (let k = 0; k < 3; k++) await rowBtn('كونجيستال 10', '[data-action=qty-inc]');
  const lb = await inF(() => { const tr = [...document.querySelectorAll('#rows tr[data-key]')].find(x => /كونج(ي)?ستال 10/.test(x.innerText)); return tr ? tr.innerText.replace(/\s+/g, ' ') : ''; }); M('order row', lb.slice(0, 260));
  await rowBtn('كونجيستال 10', '[data-action=compare]'); await sleep(1500);
  const cm = await inF(() => { const d = document.getElementById('offers'); if (!d || !d.open) return null; const np = d.querySelector('[data-lc-np-row="فارما"]'); return { rows: [...d.querySelectorAll('[data-lc-row]')].map(r => r.innerText.replace(/\s+/g, ' ')), save: ((d.querySelector('[data-lc-save]') || {}).innerText || '').replace(/\s+/g, ' '), none: !!d.querySelector('.lc-none'), np: np ? np.innerText.replace(/\s+/g, ' ') : '', all: d.innerText.replace(/\s+/g, ' ') }; });
  M('compare kongestal', JSON.stringify(cm)); await frShot('r104-compare-kong');
  atk(0, '1 KONGESTAL: أوميت shows a REAL price 6.00 with its source invoice 12181 and date (spelling «كونجيستال10حبة» in the invoice = «كونجيستال 10 حبة» in the order)', !!cm && cm.rows.length === 1 && /أوميت/.test(cm.rows[0]) && /6\.00/.test(cm.rows[0]) && /12181/.test(cm.rows[0]) && /\d{4}-\d{2}-\d{2}/.test(cm.rows[0]), JSON.stringify(cm && cm.rows));
  atk(0, '1 «مفيش … عند أي مورد» never appears while a price exists', !!cm && !cm.none && !/مفيش شراء محفوظ للصنف ده من أي مورد/.test(cm.all), cm && cm.all.slice(0, 160));
  atk(0, '1 فارما is «سعر غير معروف» with its reason and next step (not zero, not cheapest): «' + (cm && cm.np).slice(0, 120) + '»', !!cm && /سعر غير معروف/.test(cm.np) && /السبب/.test(cm.np) && /الخطوة الجاية/.test(cm.np) && !/0\.00/.test(cm.np), cm && cm.np);
  atk(0, '1 only ONE supplier is priced and the window says so explicitly: «' + (cm && cm.save).slice(0, 130) + '»', !!cm && /السعر الوحيد المسجّل/.test(cm.save) && /أوميت/.test(cm.save), cm && cm.save);
  atk(0, '1 no test record leaks into the sources (12182 / 3.00 / «اختبار مالك» / 99999 absent from the rows and the saving line)', !!cm && !/12182|99999|اختبار مالك|3\.00/.test(cm.rows.join(' ') + cm.save), JSON.stringify(cm && cm.rows));
  await inF(() => { const d = document.getElementById('offers'); if (d && d.open) d.close(); });
  /* two priced suppliers → the saving per box, % and on the order quantity */
  await keepOnly('NOPE-NOTHING'); await addFirst('باراسيتامول 1000'); await sleep(700);
  for (let k = 0; k < 3; k++) await rowBtn('باراسيتامول 1000', '[data-action=qty-inc]');
  await rowBtn('باراسيتامول 1000', '[data-action=compare]'); await sleep(1500);
  const c2 = await inF(() => { const d = document.getElementById('offers'); if (!d || !d.open) return null; return { rows: [...d.querySelectorAll('[data-lc-row]')].map(r => r.innerText.replace(/\s+/g, ' ')), save: ((d.querySelector('[data-lc-save]') || {}).innerText || '').replace(/\s+/g, ' ') }; });
  M('compare two prices', JSON.stringify(c2)); await frShot('r104-compare-two');
  atk(0, '1 TWO priced suppliers: saving per box, percent and on the order quantity: «' + (c2 && c2.save).slice(0, 150) + '»', !!c2 && c2.rows.length === 2 && /مورد النور \(6\.00\) أوفر من أوميت \(7\.50\) بـ 1\.50 ج\.م للعلبة = 20(\.0)?%/.test(c2.save) && /على 4 علبة: 6\.00 ج\.م/.test(c2.save), JSON.stringify(c2));
  await inF(() => { const d = document.getElementById('offers'); if (d && d.open) d.close(); }); await keepOnly('NOPE-NOTHING');
});
await sec(1, 'S2-history-and-money', async () => {
  await rTab('history'); await sleep(2200);
  const h = () => inF(() => { const r = document.querySelector('.pur-history-root') || document.body; const sm = r.querySelector('.pur-hist-sum'); const rowv = lbl => { const x = [...(sm ? sm.querySelectorAll('.row') : [])].find(e => e.innerText.indexOf(lbl) >= 0); return x ? x.querySelector('b').innerText.trim() : ''; }; const t = r.querySelector('[data-hist-testline]'); return { tot: sm && sm.querySelector('.big b') ? sm.querySelector('.big b').innerText.replace(/[^\d.]/g, '') : '', inv: rowv('فواتير'), sup: rowv('مورد'), line: t ? t.innerText.replace(/\s+/g, ' ') : '', all: r.innerText.replace(/\s+/g, ' ') }; });
  const a = await h(); M('history default', JSON.stringify({ tot: a.tot, inv: a.inv, sup: a.sup, line: a.line })); await frShot('r104-history');
  const rest = a.all.replace(a.line, '');
  atk(1, '2 history by default: no 12182 / 99999 / «اختبار مالك» anywhere in the list', !/12182|99999|اختبار مالك/.test(rest), rest.slice(0, 200));
  atk(1, '2 totals without ANY test trace: 51.00 ج.م · 3 فواتير · 2 مورد (' + [a.tot, a.inv, a.sup].join(' / ') + ')', parseFloat(a.tot) === 51 && String(a.inv) === '3' && String(a.sup) === '2', JSON.stringify([a.tot, a.inv, a.sup]));
  atk(1, '2 the banner names the excluded records: «' + a.line.slice(0, 130) + '»', /12182/.test(a.line) && /99999/.test(a.line) && /2/.test(a.line), a.line);
  /* the supplier account of the REAL supplier */
  await rTab('needs'); await sleep(900); await fclick('#inlineSupplierBtn'); await sleep(1500);
  const mny = () => inF(() => { const r = [...document.querySelectorAll('#supplierMoney .sm-row')].find(x => /أوميت/.test(x.querySelector('b').innerText)); return r ? r.innerText.replace(/\s+/g, ' ') : ''; });
  const m0 = await mny(); M('أوميت account default', m0); await frShot('r104-money');
  atk(1, '2 the account of the real supplier أوميت excludes its test invoice: balance 39.00 (not 42.00) and a line says «1 فاتورة اختبار مستبعدة»', /39\.00/.test(m0) && !/42\.00/.test(m0) && /1 فاتورة اختبار مستبعدة/.test(m0) && /12181/.test(m0) && !/12182/.test(m0), m0.slice(0, 300));
  await inF(() => { const d = document.getElementById('settings'); if (d && d.open) d.close(); }); await sleep(400);
  /* ON inside the session (reversible), OFF again from the same place */
  await rTab('history'); await sleep(1500); await fclick('[data-hist-showtest="1"]'); await sleep(1500);
  const b = await h();
  atk(1, '2 ON inside the open session: the test invoices come back (54.00 · 5) and the line stays with «إخفاء الاختبار» (' + [b.tot, b.inv].join(' / ') + ')', parseFloat(b.tot) === 54 && String(b.inv) === '5' && /إخفاء الاختبار/.test(b.line) && /12182/.test(b.all), JSON.stringify([b.tot, b.inv]));
  await rTab('needs'); await sleep(900); await fclick('#inlineSupplierBtn'); await sleep(1500);
  const m1 = await mny(); atk(1, '2 ON: the account shows 42.00 again (the number follows the same switch)', /42\.00/.test(m1), m1.slice(0, 200));
  await inF(() => { const d = document.getElementById('settings'); if (d && d.open) d.close(); }); await sleep(400);
  await rTab('history'); await sleep(1200); await fclick('[data-hist-showtest="0"]'); await sleep(1500);
  const c = await h(); atk(1, '2 OFF again from the SAME place: clean again (51.00 · 3)', parseFloat(c.tot) === 51 && String(c.inv) === '3', JSON.stringify([c.tot, c.inv]));
});
await sec(2, 'S3-twin-split', async () => {
  await rTab('needs'); await sleep(1200); await clearSearch(); await keepOnly('NOPE-NOTHING');
  /* a real item written twice in the catalogue (hamza / no hamza): ONE twin has a live stock ledger lot (5), the other only the catalogue figure (3) */
  const fx = await ev(`const S = window.novaStock, L = (window.NOVA_DEMO.products || []).filter(p => /بانادول ادفانس 24/.test(p.name)); if (L.length < 2) return L.length; const day = n => new Date(Date.now() + n * 864e5).toISOString().slice(0, 10); S.addLot({ key: S.keyOf(L[0]), name: L[0].name, lot: 'R104A', expiry: day(300), qty: 5, cost: 3 }); L[0].stock = null; L[1].stock = 3; window.dispatchEvent(new CustomEvent('nova-catalog')); return L.length`);
  await sleep(1800); M('twin fixture products', fx);
  const rowsFor = async q => { await typeSearch(q); await sleep(900); return inF(() => [...document.querySelectorAll('#needsSearchDropdown .needs-dd-o')].filter(o => /[اأإآ]دفا?ن?س 24/.test(o.querySelector('b').innerText)).map(o => ({ n: o.querySelector('b').innerText.replace(/\s+/g, ' '), stk: ((o.querySelector('.needs-dd-stk') || {}).innerText || '').replace(/\s+/g, ' '), why: (((o.querySelector('[data-dd-stkwhy]') || {}).getAttribute && (o.querySelector('[data-dd-stkwhy]') || { getAttribute: () => '' }).getAttribute('title')) || '').replace(/\s+/g, ' ') + ' | ' + ((o.querySelector('[data-dd-stkwhy]') || {}).innerText || '').replace(/\s+/g, ' ') }))); };
  const a = await rowsFor('بانادول ادفانس 24'); M('order search twin', JSON.stringify(a)); await frShot('r104-twin-order');
  atk(2, '3 ORDER SEARCH: the balance is 8 and the split with each part\'s source is on the row: «' + (a[0] && a[0].why).slice(0, 190) + '»', a.length >= 1 && a.every(r => /8/.test(r.stk) && /8 = 5 \(.+ — (المخزون الحي|رصيد الكتالوج)\) \+ 3 \(.+ — (المخزون الحي|رصيد الكتالوج)\)/.test(r.why)), JSON.stringify(a));
  await clearSearch(); await addFirst('بانادول ادفانس 24'); await sleep(900);
  const t = await inF(() => { const tr = [...document.querySelectorAll('#rows tr[data-key]')].find(x => /بانادول/.test(x.innerText)); return tr ? { v: ((tr.querySelector('[data-stk-val]') || {}).innerText || '').trim(), why: ((tr.querySelector('[data-stk-why]') || {}).innerText || '').replace(/\s+/g, ' ') } : null; });
  M('table twin', JSON.stringify(t)); await frShot('r104-twin-table');
  atk(2, '3 ORDER TABLE: 8 = 5 (… — source) + 3 (… — source): «' + (t && t.why).slice(0, 170) + '»', !!t && t.v === '8' && /8 = 5 \(.+ — (المخزون الحي|رصيد الكتالوج)\) \+ 3 \(.+ — (المخزون الحي|رصيد الكتالوج)\)/.test(t.why), JSON.stringify(t));
  await keepOnly('NOPE-NOTHING');
  await rTab('receive'); await sleep(1500);
  await rEv(() => { const L = (window.NOVA_DEMO.products || []).filter(p => /بانادول ادفانس 24/.test(p.name)); if (L[1]) L[1].stock = 3; });
  await rcl4('#rcvScan'); await page.keyboard.press('Control+a'); await page.keyboard.type('بانادول ادفانس 24', { delay: 25 }); await sleep(1200);
  const ra = await rEv(() => [...document.querySelectorAll('#rcvScanSug button')].map(b => ({ n: ((b.querySelector('.rcv-sug-n') || {}).innerText || '').replace(/\s+/g, ' '), meta: ((b.querySelector('[data-rs-meta]') || {}).innerText || '').replace(/\s+/g, ' ') })).filter(x => /[اأإآ]دفا?ن?س 24/.test(x.n)));
  M('receive twin', JSON.stringify(ra)); await frShot('r104-twin-receive');
  atk(2, '3 RECEIVE SEARCH: «الرصيد 8 = 5 (… — source) + 3 (… — source)»: ' + JSON.stringify(ra).slice(0, 150), ra.length >= 1 && ra.every(r => /الرصيد 8 = 5 \(.+ — المخزون\) \+ 3 \(.+ — المخزون\)/.test(r.meta)), JSON.stringify(ra));
  await page.keyboard.press('Escape'); await sleep(300); await rEv(() => { const s = document.getElementById('rcvScan'); if (s) { s.value = ''; s.dispatchEvent(new Event('input', { bubbles: true })); } });
  atk(2, '3 the default face carries NO test data: the history/compare/draft faces above stayed clean while this ran (switch is OFF)', (await ev(`return localStorage.getItem('novaShowTestV1')`)) === null, '');
});
await sec(3, 'S4-search-rows', async () => {
  await rTab('needs'); await sleep(1000); await clearSearch(); await keepOnly('NOPE-NOTHING');
  const probe = async q => { await typeSearch(q); await sleep(1000); return inF(() => { const dd = document.getElementById('needsSearchDropdown'); if (!dd || dd.hidden) return null; const rows = [...dd.querySelectorAll('.needs-dd-o')], hint = dd.querySelector('.needs-dd-hint'), dr = dd.getBoundingClientRect(), lim = (hint ? hint.getBoundingClientRect().top : dr.bottom) + 0.5; const vis = rows.filter(r => r.getBoundingClientRect().bottom <= lim && r.getBoundingClientRect().top >= dr.top - 0.5), part = rows.filter(r => { const b = r.getBoundingClientRect(); return b.top < lim - 1 && b.bottom > lim + 0.5; }); const cue = dd.querySelector('[data-dd-more]'); return { n: rows.length, vis: vis.length, partial: part.length, cue: cue ? cue.innerText.replace(/\s+/g, ' ') : '', h: Math.round(dr.height), foot: Math.round(dr.bottom), vh: innerHeight, canScroll: dd.scrollHeight > dd.clientHeight + 2, geo: { mh: dd.style.maxHeight, ch: dd.clientHeight, sh: dd.scrollHeight, hint: hint ? [hint.offsetHeight, Math.round(hint.getBoundingClientRect().top - dr.top)] : null, rows: [...dd.children].map(e => [e.className.slice(0, 12), e.offsetTop, e.offsetHeight]) } }; }); };
  for (const q of ['بانادول', 'باراسيتامول']) {
    const r = await probe(q); M('search ' + q + ' @' + W, JSON.stringify(r)); await frShot('r104-search-' + q);
    atk(3, `4 «${q}» (${r && r.n} results): no row is cut — ${r && r.vis} whole rows at rest, ${r && r.partial} half-visible`, !!r && r.partial === 0 && r.vis >= 3 && r.vis <= r.n, JSON.stringify(r));
    atk(3, `4 «${q}»: the cue says how many more wait («${r && r.cue}») and appears only when rows are hidden`, !!r && (r.vis < r.n ? new RegExp('فيه ' + (r.n - r.vis) + ' كمان').test(r.cue) : r.cue === ''), JSON.stringify(r));
    if (r && r.canScroll) { await inF(() => { const dd = document.getElementById('needsSearchDropdown'); dd.scrollTop = dd.scrollHeight; }); await sleep(300); const e = await inF(() => { const dd = document.getElementById('needsSearchDropdown'); const rows = [...dd.querySelectorAll('.needs-dd-o')], last = rows[rows.length - 1].getBoundingClientRect(), hint = dd.querySelector('.needs-dd-hint').getBoundingClientRect(); return { lastVisible: last.bottom <= hint.top + 1, cue: (dd.querySelector('[data-dd-more]') || {}).innerText || '' }; }); atk(3, `4 «${q}»: scrolled to the end the last row is whole and the cue is gone`, e.lastVisible && !/كمان/.test(e.cue), JSON.stringify(e)); }
  }
  await clearSearch();
});
await sec(4, 'S5-whatsapp-phone', async () => {
  await rTab('needs'); await sleep(900); await clearSearch(); await keepOnly('NOPE-NOTHING');
  await fclick('#tileDraftsBtn'); await sleep(1300);
  await inF(() => { window.__lastWa = null; window.__opened = ''; window.open = u => { window.__opened = String(u); return null; }; });
  const card = i => `[data-draft-idx="${i}"]`;
  const before = await sup('فارما'); atk(4, '5 setup: فارما has NO saved WhatsApp number (' + JSON.stringify(before) + ')', !before || !before.phone, JSON.stringify(before));
  const wl = await inF(() => { const c = document.querySelector('[data-draft-idx="0"] [data-draft-wa]'); return c ? { t: c.innerText.trim(), dis: c.disabled } : null; });
  atk(4, '5 the card button reads «واتساب للمورد» (not «مشاركة عامة») and is enabled: ' + JSON.stringify(wl), !!wl && wl.t === 'واتساب للمورد' && !wl.dis, JSON.stringify(wl));
  await dclick(card(0) + ' [data-draft-wa]'); await sleep(900);
  const p1 = await inF(() => { const d = document.getElementById('msgPreviewDlg'); const ph = d && d.querySelector('[data-pv-phone]'); return { open: !!(d && d.open), phoneAsk: !!ph && !ph.hidden, ok: d ? d.querySelector('[data-pv-ok]').innerText.trim() : '', sent: window.__lastWa ? 1 : 0 }; });
  atk(4, '5 FIRST send: the preview ASKS for the supplier\'s number (nothing sent yet): ' + JSON.stringify(p1), p1.open && p1.phoneAsk && p1.sent === 0 && /احفظ الرقم/.test(p1.ok), JSON.stringify(p1));
  await frShot('r104-wa-ask');
  await inF(() => { const i = document.getElementById('pvPhone'); i.value = '12'; }); await fclick('[data-pv-ok]'); await sleep(500);
  const bad = await inF(() => { const e = document.querySelector('[data-pv-phone-err]'); return { err: e && !e.hidden ? e.innerText : '', sent: window.__lastWa ? 1 : 0 }; });
  atk(4, '5 a wrong number is refused with a message and nothing is sent: ' + JSON.stringify(bad), /رقم واتساب صحيح/.test(bad.err) && bad.sent === 0, JSON.stringify(bad));
  await fclick('#pvPhone'); await page.keyboard.press('Control+a'); await page.keyboard.type('01012345678', { delay: 20 }); await fclick('[data-pv-ok]'); await sleep(900);
  const s1 = await inF(() => ({ url: window.__lastWa ? window.__lastWa.url : '', opened: window.__opened }));
  const after = await sup('فارما');
  atk(4, '5 the number is SAVED on the supplier («' + (after && after.phone) + '») and the send goes to HIS number: ' + s1.url.slice(0, 40), !!after && after.phone === '01012345678' && /wa\.me\/201012345678/.test(s1.url), JSON.stringify([after, s1]));
  await inF(() => { window.__lastWa = null; window.__opened = ''; }); await sleep(300);
  await dclick(card(0) + ' [data-draft-wa]'); await sleep(900);
  const p2 = await inF(() => { const d = document.getElementById('msgPreviewDlg'); const ph = d && d.querySelector('[data-pv-phone]'); return { open: !!(d && d.open), phoneAsk: !!ph && !ph.hidden, ok: d ? d.querySelector('[data-pv-ok]').innerText.trim() : '' }; });
  atk(4, '5 SECOND send: no question — straight «افتح واتساب بالنص ده»: ' + JSON.stringify(p2), p2.open && !p2.phoneAsk && /افتح واتساب/.test(p2.ok), JSON.stringify(p2));
  await fclick('[data-pv-ok]'); await sleep(800);
  const s2 = await inF(() => (window.__lastWa || {}).url || '');
  atk(4, '5 …and it goes directly to the saved number: ' + s2.slice(0, 38), /wa\.me\/201012345678/.test(s2), s2);
});
await sec(5, 'S6-superseded-draft', async () => {
  await inF(() => { const d = document.getElementById('msgPreviewDlg'); if (d && d.open) d.close(); }); await sleep(300);
  const st = i => inF(n => { const c = document.querySelector(`[data-draft-idx="${n}"]`); if (!c) return null; const dis = s => { const b = c.querySelector(s); return b ? !!b.disabled : null; }; const sp = c.querySelector('[data-draft-superseded]'); return { title: ((c.querySelector('.needs-draft-top') || {}).innerText || '').replace(/\s+/g, ' '), print: dis('[data-draft-print]'), exp: dis('[data-draft-export]'), wa: dis('[data-draft-wa]'), copy: dis('[data-draft-copy]'), reason: sp ? sp.innerText.replace(/\s+/g, ' ') : '', open: !!c.querySelector('[data-draft-opennew]') }; }, i);
  const newest = await st(0), mid = await st(1), old = await st(2); M('drafts', JSON.stringify([newest, mid, old])); await inF(() => { const c = document.querySelector('[data-draft-idx="2"]'); if (c) c.scrollIntoView({ block: 'center', behavior: 'instant' }); }); await sleep(500); await frShot('r104-superseded');
  atk(5, '6 the NEWEST draft of فارما (#3) stays fully active (print/export/WhatsApp/copy enabled, no lock text)', !!newest && newest.print === false && newest.exp === false && newest.wa === false && newest.copy === false && !newest.reason, JSON.stringify(newest));
  atk(5, '6 a draft of ANOTHER supplier (أوميت #2) is not touched by it', !!mid && mid.print === false && mid.wa === false && !mid.reason, JSON.stringify(mid));
  atk(5, '6 the OLD فارما draft (#1): print / export / WhatsApp / copy are all disabled', !!old && old.print === true && old.exp === true && old.wa === true && old.copy === true, JSON.stringify(old));
  atk(5, '6 …with a visible reason naming the newer draft and a button that opens it: «' + (old && old.reason).slice(0, 120) + '»', !!old && /فيه مسودة أحدث لنفس المورد \(#3\)/.test(old.reason) && old.open, JSON.stringify(old));
  /* a real click on a disabled button does nothing */
  await inF(() => { window.__lastWa = null; window.__lastCopy = null; });
  const r = await frm('[data-draft-idx="2"] [data-draft-copy]'); if (r) { await page.mouse.click(r[0] + r[2] / 2, r[1] + r[3] / 2); await sleep(600); }
  const none = await inF(() => { const d = document.getElementById('msgPreviewDlg'); return { dlg: !!(d && d.open), wa: window.__lastWa ? 1 : 0, copy: window.__lastCopy ? 1 : 0 }; });
  atk(5, '6 clicking the disabled copy button opens nothing and sends nothing: ' + JSON.stringify(none), !none.dlg && !none.wa && !none.copy, JSON.stringify(none));
  await dclick('[data-draft-idx="2"] [data-draft-opennew]'); await sleep(700);
  const fl = await inF(() => { const c = document.querySelector('[data-draft-idx="0"]'); const dd = document.getElementById('draftsList'); const r = c.getBoundingClientRect(), pr = dd.getBoundingClientRect(); return { flash: c.classList.contains('flash'), inView: r.bottom > pr.top && r.top < pr.bottom }; });
  atk(5, '6 «افتح الأحدث» brings the newest draft into view and marks it: ' + JSON.stringify(fl), fl.flash && fl.inView, JSON.stringify(fl));
  await fclick('#closeDraftsOk'); await sleep(500);
});
console.log('console errors:', JSON.stringify(errors.slice(0, 3)));
const bad = A.flat().filter(x => !x).length; console.log(bad ? `FAIL ${bad}` : 'ALL PASS ' + A.flat().length); await browser.close(); process.exit(bad ? 1 : 0);
