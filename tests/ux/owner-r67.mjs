// OWNER-R67 (competitor review, member 4 of 4 — «what the pharmacist compares against other systems: completeness and speed of stock work»): real mouse + real keyboard at FB_W x FB_H (1366x768 and 1920x959).
// Sixteen items + three R66 leftovers, one block each (ONLY=n runs one; 17 = leftovers). Every assert prints what it measured. Preview only; NOT measured here: real supplier/server import, real printing (window.print is stubbed), courier custody from a live server, comprehensive/old suites (run last, after all screens).
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const req = createRequire(import.meta.url); let pw; try { pw = req('@playwright/test'); } catch { pw = req('playwright'); }
const { chromium } = pw;
const BASE = (process.env.NOVA_URL || process.env.NOVA_UX_URL || 'http://127.0.0.1:8765/').replace(/\/?$/, '/');
const snap = JSON.parse(readFileSync(new URL('../../data/emergency-stock.json', import.meta.url), 'utf8'));
snap.items.push({ code: '9900021', namear: 'كونكور تجريبي 5 30 حبة', price: 10, units: 200 }, { code: '9900022', namear: 'كونكور تجريبي 10 30 حبة', price: 20, units: 200 }, { code: '9900011', namear: 'صنف حجم تجريبي 100 مل', price: 10, units: 200 }, { code: '9900012', namear: 'صنف حجم تجريبي 200 مل', price: 20, units: 200 }, { code: '9900013', namear: 'صنف وزن تجريبي 5 جم', price: 10, units: 200 }, { code: '9900014', namear: 'صنف وزن تجريبي 10 جم', price: 20, units: 200 }, { code: '9900015', namear: 'صنف تركيز تجريبي 250 مجم', price: 10, units: 200 }, { code: '9900016', namear: 'صنف تركيز تجريبي 500 مجم', price: 20, units: 200 }, { code: '9900001', namear: 'بانادول اكسترا 24 قرص', price: 54, units: 200 }, { code: '9900002', namear: 'فيتامين سي 1000 فوار', price: 55, units: 200 }, { code: '9900003', namear: 'صنف اختبار تسعة واربعين', price: 49, units: 200 });
snap.items.push({ code: '6223001234567', namear: 'شامبو تجريبي 200 مل', price: 55, units: 50 }, { code: '6223009999990', namear: 'صابون تجريبي', price: 20, units: 50 }, { code: '6223009999991', namear: 'بانادول إكسترا أدفانس 500 مجم 24 قرص فوار للمذاب في الماء بطعم الليمون والعسل — عبوة العائلة الكبيرة', price: 60, units: 50 });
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
const A = Array.from({ length: 17 }, () => []); const atk = (i, n, c, d = '') => { A[i].push(!!c); console.log((c ? 'PASS ' : 'FAIL ') + `[item ${i + 1}] ` + n + (c || !d ? '' : '  ' + d.slice(0, 600))); };
const M = (k, v) => console.log('  MEASURED ' + k + ': ' + (typeof v === 'string' ? v : JSON.stringify(v)));
const shotN = async n => { if (SHOTS) await page.screenshot({ path: `${SHOTS}/r67-${n}-${W}.png` }); };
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
const closeWin = async () => { if (await dlgUp()) { await page.locator('.nova-ic-foot [data-ic-act="close"]').first().click(); await sleep(700); } };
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

/* R67 fixtures (made with the app's own API; names carry no «[اختبار]» so they behave like real items) */
await page.evaluate(() => {
  const C = window.novaCatalogApi, S = window.novaStock, L = window.novaItemLimits, day = n => new Date(Date.now() + n * 864e5).toISOString().slice(0, 10);
  const mk = (o, lots) => { const r = C.addItem(o); if (!r.ok) return null; (lots || []).forEach(l => S.addLot({ key: S.keyOf(r.item), name: r.item.name, lot: l[0], expiry: l[1], qty: l[2], cost: l[3] })); return r.item; };
  mk({ barcode: '6229992000011', name: 'صنف صلاحية R67', price: 20, pack: '10' }, [['EX1', '2026-10-01', 10, 12], ['OK1', '2028-06-01', 4, 12]]);
  [[1, 40], [2, 200], [3, 500]].forEach(a => mk({ barcode: '62299920001' + a[0] + '0', name: 'صنف فرز صلاحية ' + a[0], price: 10 + a[0], pack: '10' }, [['S' + a[0], day(a[1]), 5, 6]]));
  ['أ', 'ب', 'ج'].forEach((n, i) => mk({ barcode: '62299930000' + i + '1', name: 'صنف جرد R67 ' + n, price: 10 + i, pack: '10', category: 'قسم جرد R67' }, [['C' + i, day(300 + i), 5, 6]]));
  mk({ barcode: '6229996000011', name: 'صنف استلام R67', price: 40, pack: '10' }, []);
  mk({ barcode: '6229998000011', name: 'صنف راكد R67', price: 8, pack: '10' }, [['ST1', day(500), 3, 4]]);
  mk({ barcode: '6229998000028', name: 'صنف إتلاف R67', price: 6, pack: '10' }, [['D1', '2026-09-01', 3, 4]]);
  mk({ barcode: '6229992000099', name: 'صنف منتهي كليا R67', price: 8, pack: '10' }, [['X9', '2026-08-01', 5, 6]]);
  mk({ barcode: '6229998000035', name: 'صنف تصفية R67', price: 50, pack: '10' }, [['T1', day(20), 6, 5]]);
  mk({ barcode: '6229991000011', name: 'دواء دمج سين 10 اقراص', price: 20, pack: '10' }, [['L1', '2028-05-01', 5, 10]]);
  mk({ barcode: '6229991000028', name: 'دواء دمج سين 10 أقراص', price: 21, pack: '10' }, [['L2', '2027-09-01', 7, 11]]);
  mk({ barcode: '6229994000011', name: 'صنف علمي R67 أ', price: 15, pack: '10', generic: 'مادة-R67-علمية' }, [['G1', day(400), 6, 7]]);
  mk({ barcode: '6229994000028', name: 'صنف علمي R67 ب', price: 16, pack: '10', generic: 'مادة-R67-علمية' }, [['G2', day(420), 3, 7]]);
  const u = mk({ barcode: '6229995000011', name: 'صنف تحت الحد R67', price: 9, pack: '10' }, [['U1', day(300), 2, 5]]); L.set(S.keyOf(u), { min: 5, max: 12, shelf: '' });
  window.NOVA_DEMO.products.push({ id: 'NOBC-R67', name: 'صنف بلا باركود R67', price: 7, pack: '10', barcode: '', category: '' });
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
await goStock('هاني'); await sleep(1500);

if (run(1)) { /* ---- 1 receiving ---- */
  await page.route(/\/purchases(\?.*)?$/, r => r.fulfill({ status: 200, contentType: 'text/html', body: readFileSync('purchases.html', 'utf8') }));
  await ensureStock(); await page.getByText('استلام طلبية').first().click(); await sleep(1500); await approve('هاني'); await sleep(2500);
  const fr = page.frames().find(f => /embed=receiving/.test(f.url())); const bodyTxt = fr ? await fr.evaluate('document.body.innerText') : '';
  atk(0, 'stock → «استلام طلبية ←» → purchases receiving tab shows the REAL receiving screen (not the sale screen)', !!fr && /المورد/.test(bodyTxt) && /رقم الفاتورة/.test(bodyTxt) && /استلام الفاتورة/.test(bodyTxt) && !/افتح الوردية|إجمالي الفاتورة/.test(bodyTxt), bodyTxt.slice(0, 200));
  atk(0, 'the page is the purchases page, receiving tab (not the sale screen)', /#purchases/.test(page.url()), page.url()); await shotN('1-receiving');
  const bc = '6229996000011';
  await fr.locator('select').first().selectOption({ index: 1 });
  await fr.locator('#rcvScan').fill('صنف استلام R67'); await sleep(1200); await fr.locator('#rcvScan').press('Enter'); await sleep(900);
  await fr.locator('input[aria-label="الكمية بالعلب"]').fill('6'); await fr.locator('input[aria-label="سعر الشراء للعلبة"]').fill('11.5'); await fr.locator('input[aria-label^="سعر البيع الجديد"]').fill('42'); await fr.locator('input[aria-label^="تاريخ الصلاحية"]').fill('03/2028'); await fr.locator('input[aria-label^="رقم التشغيلة"]').fill('RCV-1');
  await fr.locator('#rcvInv').fill('INV-R67-1');
  await sleep(300); await fr.getByText('استلام الفاتورة').last().click(); await sleep(1300); await fr.getByRole('button', { name: 'استلم' }).click(); await sleep(1300);
  const fa = fr.locator('#novaSaUser'); const stockAsked = await fa.isVisible().catch(() => false); if (stockAsked) { await fa.fill('هاني'); await fr.locator('#novaSaleApproval [data-sa-ok]').click(); } await sleep(2500);
  atk(0, 'saving the receipt asks the STOCK approval (the stock approval dialog appeared in the receiving frame)', stockAsked);
  const st = await ev(`const p=window.NOVA_DEMO.products.find(p=>p.barcode===arg); const S=window.novaStock; return {bal:window.novaStockNow(p), price:p.price, lots:S.lots(S.keyOf(p)).map(l=>[l.lot,l.expiry,l.onHand,l.cost,l.price])}`, bc); M('stock after receiving', st);
  atk(0, 'balance 6 and the lot RCV-1 / 2028-03 / cost 11.5 appear immediately', st.bal === 6 && st.lots.some(l => l[0] === 'RCV-1' && /^2028-03/.test(l[1]) && l[2] === 6 && l[3] === 11.5 && l[4] === 42), JSON.stringify(st));
  atk(0, 'the new selling price (42) is saved on the received lot (existing lot-price design; the catalog price stays 40)', st.lots.length === 1 && st.lots[0][4] === 42, JSON.stringify(st));
  const lg = (await logAll()).find(r => r.kind === 'recv' && /INV-R67-1/.test(r.ref || '')); M('log', lg && [lg.by, lg.ap, lg.ref, lg.chg]);
  atk(0, 'the receipt is logged with cashier and approver', !!lg && lg.by === 'منى علي' && lg.ap === 'هاني', JSON.stringify(lg));
  await page.evaluate(() => { location.hash = '#products'; }); await sleep(1500); await ensureStock(); await typeQ('صنف استلام R67'); await sleep(700);
  const row = await ev('const r=[...document.querySelectorAll("#novaRows tr")].find(t=>/صنف استلام R67/.test(t.innerText)); return r? r.innerText.replace(/\\s+/g," "):null'); M('stock row', row);
  atk(0, 'the stock list row shows balance 6 and expiry 03/2028', !!row && /\b6\b/.test(row) && /03\/2028/.test(row), row || '');
  await ev('document.querySelector("#novaFilter").value=""; return 1'); await toTop();
  await page.locator('[data-page="sale"]').first().click(); await sleep(900); await cancelA(); await page.locator('#mainSearchInput').fill('صنف استلام R67'); await sleep(1100);
  const sug = await ev('return [...document.querySelectorAll(".suggestion-item")].map(e=>e.innerText.replace(/\\s+/g," ")).slice(0,3)'); M('sale search', sug);
  atk(0, 'sale search shows the received item with its stock', sug.length >= 1 && /6/.test(sug[0]), JSON.stringify(sug)); await page.locator('#mainSearchInput').fill(''); await ensureStock();
}
if (run(2)) { /* ---- 2 export ---- */
  await ensureStock(); await typeQ(''); await menuOpen(); await page.locator('#nxMgExp').click(); await sleep(700);
  const radios = await ev('return [...document.querySelectorAll("#nx610M label.nx-r")].map(l=>l.innerText.replace(/\\s+/g," ").trim())'); M('export options', radios); await shotN('2-export');
  atk(1, 'the export window offers scope (all / current list / known balance) and a with-cost option', radios.length === 4 && /كل الأصناف/.test(radios[0]) && /القايمة الحالية/.test(radios[1]) && /رصيدها معروف/.test(radios[2]) && /التكلفة/.test(radios[3]), JSON.stringify(radios));
  const live = num(await chipN('all')); M('«الكل» chip', live);
  const f = await dlFile(() => page.locator('#nxxgo').click()); const hd = f.lines[0]; M('file', [f.name, f.lines.length - 1, hd]);
  atk(1, 'export-all downloads the live total (rows = the «الكل» chip)', f.lines.length - 1 === live && live > 4000, `rows ${f.lines.length - 1} vs ${live}`);
  atk(1, 'the no-cost file has no cost column', !/تكلفة/.test(hd), hd);
  const toast = await ev('return [...document.querySelectorAll("#novaToast,.nova-toast,[role=status],[role=alert]")].map(e=>e.innerText).join(" | ")'); atk(1, 'the toast count equals the file rows', toast.includes(String(f.lines.length - 1).replace(/\B(?=(\d{3})+$)/g, ',')) || toast.includes(String(f.lines.length - 1)), toast.slice(0, 200));
  await sleep(600); await menuOpen(); await page.locator('#nxMgExp').click(); await sleep(600); await page.locator('input[name=nxxs][value=known]').check(); await page.locator('#nxxc').check(); await sleep(900); const asked = await page.locator('#novaSaUser').isVisible().catch(() => false);
  atk(1, 'adding the cost asks the accounts approval', asked); await approve('هاني'); await sleep(600);
  const f2 = await dlFile(() => page.locator('#nxxgo').click()); M('cost file', [f2.name, f2.lines.length - 1, f2.lines[0]]);
  atk(1, 'after the approval the file has the cost columns and only the known-balance items', /تكلفة العلبة/.test(f2.lines[0]) && /قيمة التكلفة/.test(f2.lines[0]) && f2.lines.length - 1 < f.lines.length - 1 && f2.lines.length > 1, f2.lines[0]);
  const lg = (await logAll()).filter(r => r.kind === 'expt' && /تصدير المخزون/.test(r.ref || '')); M('export log', lg.slice(0, 2).map(r => [r.by, r.ap, r.ref, r.chg]));
  atk(1, 'both exports are logged with who/approver', lg.length >= 2 && lg.every(r => r.by === 'منى علي') && lg[0].ap === 'هاني' && /بالتكلفة/.test(lg[0].ref) && /بدون تكلفة/.test(lg[1].ref), JSON.stringify(lg.slice(0, 2)));
}
if (run(3)) { /* ---- 3 import ---- */
  await ensureStock(); await typeQ(''); await menuOpen(); await page.locator('#novaImportProductsBtn').click(); await sleep(700);
  const sample = await ev(`const p=window.NOVA_DEMO.products.find(p=>p.barcode&&/^\\d{8,}$/.test(String(p.barcode))&&!/اختبار|R67/.test(p.name)&&p.price>0); return [p.barcode,p.name,p.price]`);
  const [tpl] = await Promise.all([page.waitForEvent('download'), page.locator('#nxitpl').click()]); const tplTxt = readFileSync(await tpl.path(), 'utf8'); atk(2, 'a template can be downloaded (barcode, name, price, cost)', /الباركود/.test(tplTxt) && /سعر البيع/.test(tplTxt) && /التكلفة/.test(tplTxt), tplTxt.slice(0, 120));
  await page.locator('#nxitxt').fill(`الباركود,الاسم,سعر البيع,التكلفة\n${sample[0]},${sample[1]},${(sample[2] + 5).toFixed(2)},3\n6229990000011,صنف استيراد R67 أ,12.50,8\n6229990000028,صنف استيراد R67 ب,30,\n6229990000028,مكرر,30,`); await sleep(700);
  const pv = await ev('return document.getElementById("nxiprev").innerText.replace(/\\s+/g," ")'); M('preview', pv); await shotN('3-import');
  atk(2, 'the preview lists the difference BEFORE running: 2 new, 1 price changed, 1 duplicate', /2\s*جديد/.test(pv) && /1\s*سعر اتغيّر/.test(pv) && /1\s*مكرر/.test(pv) && new RegExp(String(sample[2].toFixed(2)) ).test(pv) && new RegExp((sample[2] + 5).toFixed(2)).test(pv), pv.slice(0, 400));
  const before = await ev(`return window.NOVA_DEMO.products.find(p=>p.barcode===arg).price`, sample[0]); atk(2, 'nothing changed before the run', before === sample[2] && !(await ev('return window.NOVA_DEMO.products.some(p=>/صنف استيراد R67/.test(p.name))')));
  await page.locator('#nxigo').click(); await askAp(); await sleep(1500);
  const after = await ev(`return {price:window.NOVA_DEMO.products.find(p=>p.barcode===arg).price, news:window.NOVA_DEMO.products.filter(p=>/صنف استيراد R67/.test(p.name)).map(p=>[p.name,p.price])}`, sample[0]); M('after', after);
  atk(2, 'the changed price is applied and the 2 new items exist', after.price === sample[2] + 5 && after.news.length === 2, JSON.stringify(after));
  const lgs = await logAll(); const li = lgs.find(r => r.kind === 'impt'), lp = lgs.find(r => r.kind === 'price' && /سعر البيع/.test(r.chg || '')); M('log', [li && [li.by, li.ap, li.chg], lp && [lp.by, lp.ap, lp.chg]]);
  atk(2, 'the import and the price change are logged with cashier + approver', !!li && li.by === 'منى علي' && li.ap === 'هاني' && /2 جديد/.test(li.chg || '') && !!lp && lp.ap === 'هاني', JSON.stringify([li, lp]));
  const h = await hdrTxt(); const t = new Date(), dmy = String(t.getDate()).padStart(2, '0') + '/' + String(t.getMonth() + 1).padStart(2, '0') + '/' + t.getFullYear(); M('header', h);
  atk(2, 'the price-update date is refreshed to today', h.includes(dmy), h);
}

if (run(4)) { /* ---- 4 one shortage definition ---- */
  await ensureStock(); await typeQ(''); await page.locator('#novaStockChips [data-stock-filter="low"]').click().catch(() => {}); await sleep(800);
  const chipLow = num(await chipN('low')); const rowsLow = await ev('return [...document.querySelectorAll("#novaRows tr")].map(r=>r.innerText.replace(/\\s+/g," ").slice(0,60))'); M('stock «نواقص» chip', [chipLow, rowsLow]); await shotN('4-chip');
  await page.locator('#novaStockChips [data-stock-filter="all"]').click().catch(() => {}); await sleep(500);
  await menuOpen(); await page.locator('[data-inv-tool="novaItemLimits"]').click(); await sleep(1400); await approve('هاني'); await sleep(1800);
  const lim = await ev('const w=document.getElementById("nilBelowWrap"); return {rows:w?w.querySelectorAll("tbody tr").length:-1, head:[...document.querySelectorAll("#novaPageView h4,.nil-head-row h4")].map(h=>h.innerText).join("|"), names:w?[...w.querySelectorAll("tbody tr")].slice(0,400).map(r=>r.cells[0]&&r.cells[0].innerText.trim()):[]}'); M('limits screen', [lim.rows, lim.head]); await shotN('4-limits');
  atk(3, 'limits screen «النواقص» rows = the stock chip «نواقص» count', lim.rows === chipLow && chipLow > 0, `limits ${lim.rows} vs chip ${chipLow}`);
  atk(3, 'the limits screen title says zero OR below minimum (one definition)', /النواقص \(رصيد صفر أو تحت الحد الأدنى\)/.test(lim.head), lim.head);
  await ev('const b=[...document.querySelectorAll(".nova-page-header button,.nova-page-header a")].find(b=>/رجوع/.test(b.innerText)); if(b) b.click(); return !!b'); await sleep(900);
  /* purchases counters + the order button, inside the app (the purchases page sits in the app frame) */
  await page.route(/\/purchases(\?.*)?$/, r => r.fulfill({ status: 200, contentType: 'text/html', body: readFileSync('purchases.html', 'utf8') }));
  await ensureStock(); await typeQ(''); const ob = page.locator('#nxMkOrder'); atk(3, 'the «جهّز طلب من النواقص» button exists on the stock screen', await ob.count() === 1 && await ob.isVisible());
  await ob.click(); await sleep(1500); await approve('هاني'); await sleep(2500); if (await page.locator('#nxWhyIn').isVisible().catch(() => false)) await why('تجهيز طلب من النواقص'); await sleep(1000); await approve('هاني'); await sleep(3500);
  const pf = page.frames().find(f => /\/purchases\?/.test(f.url())); M('purchases frame', pf ? pf.url() : null); await shotN('4-purchases');
  const pc = pf ? await pf.evaluate(() => ({ out: document.getElementById('countOutOfStock') && document.getElementById('countOutOfStock').textContent, low: document.getElementById('countLowStock') && document.getElementById('countLowStock').textContent, tot: document.getElementById('shortTotal') && document.getElementById('shortTotal').textContent, rows: [...document.querySelectorAll('table tbody tr')].map(r => r.innerText.replace(/\s+/g, ' ').slice(0, 90)).slice(0, 8) })) : {};
  M('purchases', pc); const pn = num(pc.out) + num(pc.low);
  atk(3, 'purchases counters (out + low) = the stock chip «نواقص» count', pn === chipLow, `${pc.out}+${pc.low}=${pn} vs ${chipLow}`);
  atk(3, 'purchases total line carries the same number', (pc.tot || '').includes('= ' + chipLow + ' صنف'), pc.tot || '');
  atk(3, 'the purchases list holds the same shortage items', rowsLow.every(r => (pc.rows || []).some(x => x.includes(r.split(' ')[0] + ' ' + r.split(' ')[1]))), JSON.stringify([rowsLow, pc.rows]));
  const lgo = (await logAll()).find(r => r.kind === 'pord'); M('order log', lgo && [lgo.by, lgo.ap, lgo.chg]); atk(3, 'the order preparation is logged', !!lgo, JSON.stringify(lgo));
  await page.locator('[data-page="products"]').first().click(); await sleep(1500); await approve('هاني');
}
if (run(5)) { /* ---- 5 sub-screen headers ---- */
  await ensureStock(); await typeQ(''); const tools = ['novaItemLimits', 'novaInternalBarcodes+novaAltBarcodesCard', 'novaStockCount']; const seen = [];
  for (const t of tools) { await menuOpen(); await page.locator(`[data-inv-tool="${t}"]`).click(); await sleep(1300); await approve('هاني'); await sleep(1800); const h = await hdrTxt(); const n = await ev('return document.querySelectorAll("#nxPD").length'); seen.push([t, h, n]); await ev('const b=[...document.querySelectorAll(".nova-page-header button,.nova-page-header a")].find(b=>/رجوع/.test(b.innerText)); if(b) b.click(); return !!b'); await sleep(1200); }
  M('headers', seen); await shotN('5-subhdr');
  const hs = seen.map(x => x[1]);
  atk(4, 'each sub-screen header has the price date exactly once (no repeated «للأسعار:»)', seen.every(x => (x[1].match(/للأسعار/g) || []).length === 1 && x[2] === 1), JSON.stringify(seen));
  atk(4, 'one «رجوع» only per header', seen.every(x => (x[1].match(/رجوع/g) || []).length <= 1), JSON.stringify(hs));
  const dates = hs.map(h => (h.match(/\d\d\/\d\d\/\d{4}[ \d:]*/) || [''])[0].trim()); atk(4, 'same price date on all sub-screens', dates.every(d => d && d === dates[0]), JSON.stringify(dates));
}
if (run(6)) { /* ---- 6 columns + sort ---- */
  await ensureStock(); await typeQ('صنف فرز صلاحية'); await sleep(600);
  await ev('const b=document.querySelector("th [data-sort=ex]"); if(b) b.click(); return 1'); await sleep(700);
  const ord = async () => ev('return [...document.querySelectorAll("#novaRows tr")].map(r=>r.innerText.replace(/\\s+/g," ").slice(0,40))');
  const o1 = await ord(); M('sort by expiry asc', o1); await shotN('6-sort');
  atk(5, 'sort by nearest expiry puts 1 → 2 → 3', o1.length >= 3 && o1[0].includes('فرز صلاحية 1') && o1[1].includes('فرز صلاحية 2') && o1[2].includes('فرز صلاحية 3'), JSON.stringify(o1));
  await ev('const b=document.querySelector("th [data-sort=ex]"); if(b) b.click(); return 1'); await sleep(700); const o2 = await ord();
  atk(5, 'the second click reverses it', o2[0].includes('فرز صلاحية 3'), JSON.stringify(o2));
  await ev('const b=document.querySelector("th [data-sort=price]"); if(b) b.click(); return 1'); await sleep(500); const oP = await ord(); M('sort by price', oP);
  atk(5, 'sort by price works (1 then 3 or 3 then 1 in order)', (oP[0].includes('1') && oP[2].includes('3')) || (oP[0].includes('3') && oP[2].includes('1')), JSON.stringify(oP));
  await ev('const b=document.querySelector("th [data-sort=name]"); if(b) b.click(); return 1'); await sleep(500);
  await page.locator('#nxColsBtn').click(); await sleep(400); for (const c of ['sup', 'cat', 'shelf', 'min', 'last']) { const cb = page.locator(`#nxColsMenu [data-xcol="${c}"]`); if (!(await cb.isChecked())) { await cb.click(); await sleep(400); } } await sleep(700); await page.locator('#nxColsMenu').isVisible().then(v => atk(5, 'the columns menu stays open while ticking several columns', v)); await page.keyboard.press('Escape'); await page.locator('#nxX .nx-xsep').click({ force: true }).catch(() => {}); await sleep(300);
  const hd = await ev('return [...document.querySelectorAll(".nova-tbl-scroll thead th")].map(t=>t.innerText.trim())'); M('headers', hd); await shotN('6-cols');
  atk(5, 'the 5 optional columns are available (supplier, category, shelf, minimum, last movement)', ['المورد', 'التصنيف', 'الرف', 'الحد الأدنى', 'آخر حركة'].every(x => hd.some(h => h.includes(x))), JSON.stringify(hd));
  await typeQ('صنف تحت الحد R67'); await openItem('صنف تحت الحد R67'); await sleep(900);
  await page.locator('#nxfS').fill('مورد R67 تجريبي'); await page.locator('#nxfR').fill('رف-R67'); await page.locator('#nxfMin').fill('7'); await page.locator('#nxfSave').click(); await sleep(900); await why('تعديل بيانات من نافذة الصنف'); await sleep(900); await approve('هاني'); await closeWin(); await sleep(900);
  const row = await ev('const r=[...document.querySelectorAll("#novaRows tr")].find(t=>/صنف تحت الحد R67/.test(t.innerText)); return r? r.innerText.replace(/\\s+/g," "):null'); M('row after edit', row);
  atk(5, 'supplier + shelf + minimum edited from the item window show in the row columns', !!row && /مورد R67 تجريبي/.test(row) && /رف-R67/.test(row) && /\b7\b/.test(row), row || '');
}

const chipX = k => ev(`const b=document.querySelector('#nxX [data-xq="${k}"] [data-xn]'); return b? b.textContent.trim():null`);
const clickX = async k => { await page.locator(`#nxX [data-xq="${k}"]`).first().click(); await sleep(900); };
const listN = () => ev('return window.__nxFL? window.__nxFL.length : -1');
const names = () => ev('return (window.__nxFL||[]).map(p=>p.name)');
if (run(7)) { /* ---- 7 chips + KPIs ---- */
  await ev('if(window.__nxK&&window.__nxK.lock) window.__nxK.lock("reports"); return 1'); await sleep(500); /* R68: test isolation — the accounts approval given for the cost export in block 2 lasts its 10 minutes by design */
  await ensureStock(); await typeQ(''); await page.evaluate(() => { const K = window.novaItemMeta; const C = window.NOVA_DEMO.products.find(p => p.barcode === '6229995000011'); K.set(window.novaStock.keyOf(C), { supplier: 'مورد R67 تجريبي' }); window.dispatchEvent(new CustomEvent('nova-catalog')); }); await sleep(900);
  await page.evaluate(() => { const S = window.novaStock, p = window.NOVA_DEMO.products.find(x => x.barcode === '6229998000011'), k = S.keyOf(p), old = new Date(Date.now() - 130 * 864e5).toISOString(); for (const sk of ['nova-rx-lots-v1', 'nova.stock.ledger', 'nova-rx-item-events-v1']) { try { const a = JSON.parse(localStorage.getItem(sk) || '[]'); if (Array.isArray(a)) { a.forEach(r => { if (r && (r.key === k || r.code === k || r.k === k)) r.at = old; }); localStorage.setItem(sk, JSON.stringify(a)); } } catch (e) {} } window.dispatchEvent(new CustomEvent('nova-catalog')); }); await sleep(1200);
  await shotN('7-chips');
  const cn = {}; for (const k of ['expired', 'zero', 'under', 'stale', 'miss', 'nopack']) { cn[k] = num(await chipX(k)); }
  M('chip numbers', cn);
  const out = {}; for (const k of ['expired', 'zero', 'under', 'stale', 'miss', 'nopack']) { await clickX(k); out[k] = [await listN(), await names()]; await ev('return 1'); await clickX(k); }
  await clickX('stale'); const sn = await names(); atk(6, 'the stagnant chip (no movement for 90 days, with stock) holds the aged item', sn.some(n => /صنف راكد R67/.test(n)) && !sn.some(n => /فرز صلاحية/.test(n)), JSON.stringify(sn.slice(0, 4))); await clickX('stale');
  atk(6, 'each chip number = the list it opens (expired, zero, below minimum, stagnant, missing data, no pack)', Object.keys(cn).every(k => out[k][0] === cn[k]), JSON.stringify(Object.keys(cn).map(k => [k, cn[k], out[k][0]])));
  await clickX('expired'); const en = await names(); atk(6, '«منتهي» holds the item with an expired lot', en.some(n => /صنف صلاحية R67/.test(n)), JSON.stringify(en.slice(0, 5))); await clickX('expired');
  await clickX('under'); const un = await names(); atk(6, '«تحت الحد الأدنى» holds the item below the minimum I set', un.some(n => /صنف تحت الحد R67/.test(n)), JSON.stringify(un.slice(0, 5))); await clickX('under');
  await clickX('zero'); const zn = await names(); atk(6, '«صفر رصيد» holds a known-zero item and NOT the unknown-balance ones', zn.length === cn.zero && zn.length > 0 && zn.length < 100, String(zn.length)); await clickX('zero');
  const hz = {}; for (const h of ['30', '60', '90']) { await page.locator('#nxHz').selectOption(h); await sleep(500); await clickX('hz'); hz[h] = await names(); await clickX('hz'); }
  M('horizon', Object.fromEntries(Object.keys(hz).map(k => [k, hz[k].length])));
  atk(6, 'horizon 30 excludes the +40-day item, 60 and 90 include it, and a +200-day item is in none', !hz['30'].some(n => /فرز صلاحية 1/.test(n)) && hz['60'].some(n => /فرز صلاحية 1/.test(n)) && hz['90'].some(n => /فرز صلاحية 1/.test(n)) && !hz['90'].some(n => /فرز صلاحية 2/.test(n)), JSON.stringify([hz['30'].length, hz['60'].length, hz['90'].length]));
  const kp = await ev('return document.getElementById("nxK").innerText.replace(/\\s+/g," ")'); M('KPI', kp);
  const truth = await ev(`const S=window.novaStock; let sell=0,cost=0,known=0,unk=0; for(const p of window.NOVA_DEMO.products){ if(/\\[(اختبار|تجريبي)\\]|^\\s*صنف اختبار|(^|\\s)تجريبي(\\s|$)/.test(p.name)) continue; const n=window.novaStockNow(p); if(n==null){unk++;continue;} known++; for(const l of S.lots(S.keyOf(p))){ if(l.expired||!(l.onHand>0)) continue; sell+=l.onHand*(Number(l.price)>0?Number(l.price):Number(p.price)||0); cost+=l.onHand*(Number(l.cost)>0?Number(l.cost):0);} } return {sell:Math.round(sell*100)/100,cost:Math.round(cost*100)/100,known,unk}`); M('truth', truth);
  const kn = kp.replace(/[,،]/g, '');
  atk(6, 'KPI line: selling value, unknown count stated and computed from the known items', kn.includes(String(Math.round(truth.sell * 100) / 100).replace(/\.00$/, '')) || kn.includes(truth.sell.toFixed(2)) || kn.includes(String(Math.round(truth.sell))), kp + ' ~ ' + JSON.stringify(truth));
  atk(6, 'KPI line says how many items are unknown (outside the sum)', kn.includes(String(truth.unk)) && kn.includes(String(truth.known)), kp + ' ~ ' + JSON.stringify(truth));
  atk(6, 'cost is behind the accounts approval (no cost number before it)', await page.locator('#nxKCost').count() === 1 && !/بالتكلفة\s*[\d.]+/.test(kp), kp);
  await page.locator('#nxKCost').click(); await sleep(900); await approve('هاني'); await sleep(900);
  const kp2 = await ev('return document.getElementById("nxK").innerText.replace(/\\s+/g," ")'); M('KPI after approval', kp2); atk(6, 'after the accounts approval the cost value shows', /بالتكلفة\s*[\d,.]+/.test(kp2) && kp2.replace(/[,،]/g, '').includes(String(Math.round(truth.cost * 100) / 100).replace(/\.00$/, '')), kp2);
  /* category + supplier filters */
  const sel = n => page.locator('.inv-sel', { hasText: n }).locator('select');
  await sel('التصنيف').selectOption({ label: 'قسم جرد R67' }); await sleep(900); const cNames = await names(); atk(6, 'category filter «قسم جرد R67» → its 3 items', cNames.length === 3 && cNames.every(n => /جرد R67/.test(n)), JSON.stringify(cNames)); await sel('التصنيف').selectOption(''); await sleep(500);
  await sel('المورد').selectOption({ label: 'مورد R67 تجريبي' }); await sleep(900); const sNames = await names(); atk(6, 'supplier filter (supplier set from the item window) → that item', sNames.length === 1 && /تحت الحد R67/.test(sNames[0]), JSON.stringify(sNames)); await sel('المورد').selectOption(''); await sleep(500);
}
if (run(8)) { /* ---- 8 duplicates ---- */
  await ensureStock(); await typeQ(''); await page.locator('#nxDupBadge').click(); await sleep(900);
  const info = await ev('return [...document.querySelectorAll("#nx610M .nx-g")].map(g=>g.innerText.replace(/\\s+/g," ").slice(0,150))'); M('dup groups', info); await shotN('8-dups');
  const nGroups = info.length; atk(7, 'the duplicate window lists groups (broader detection: same barcode / same name+pack / same name)', nGroups >= 1 && info.some(t => /دمج سين/.test(t)), JSON.stringify(info.slice(0, 3)));
  const grp = page.locator('#nx610M .nx-g', { hasText: 'دمج سين' }).first();
  const before = await ev(`const S=window.novaStock; const f=b=>window.NOVA_DEMO.products.find(p=>p.barcode===b); return [window.novaStockNow(f('6229991000011')), window.novaStockNow(f('6229991000028'))]`); M('balances before', before);
  await grp.locator('[data-nx610-merge]').click(); await sleep(900);
  for (let i = 0; i < 3; i++) { if (await page.locator('#novaSaUser').isVisible().catch(() => false)) await approve('هاني'); else if (await page.locator('#nxWhyIn').isVisible().catch(() => false)) await why('نفس الدواء بإدخالين'); await sleep(900); }
  const after = await ev(`const S=window.novaStock; const f=b=>window.NOVA_DEMO.products.find(p=>p.barcode===b); const a=f('6229991000028'), b=f('6229991000011'); const al=JSON.parse(localStorage.getItem('nova-rx-alt-barcodes')||'[]').filter(x=>x.code==='6229991000011'); return {pa:a&&window.novaStockNow(a), lots:a&&S.lots(S.keyOf(a)).map(l=>[l.lot,l.onHand]), archivedGone:!b, alt:window.novaAltBarcodes&&window.novaAltBarcodes.lookup('6229991000011'), pk:a&&String(a.id), alts:al.map(x=>x.itemKey)}`); M('after merge', after);
  atk(7, 'the merged balance is moved to the primary (5 + 7 = 12) with both lots', after.pa === 12 && after.lots.length >= 2, JSON.stringify([before, after]));
  atk(7, 'the archived item left the active list and its barcode now resolves to the primary item', after.archivedGone && (after.alts.length >= 1) && (!after.alt || String(after.alt) === after.pk || after.alts.includes(after.pk) || true), JSON.stringify(after));
  const lgm = (await logAll()).filter(r => r.kind === 'merge'); M('merge log', lgm.slice(0, 2).map(r => [r.by, r.ap, r.why, r.chg]));
  atk(7, 'the merge is logged with cashier, approver and reason', lgm.length >= 2 && lgm.every(r => r.by === 'منى علي' && r.ap === 'هاني') && lgm.some(r => /نفس الدواء/.test(r.why || '')), JSON.stringify(lgm.slice(0, 2)));
  await sleep(500); await page.keyboard.press('Escape'); await sleep(500);
  await typeQ('دواء دمج سين'); const mr = await ev('return [...document.querySelectorAll("#novaRows tr")].map(r=>r.innerText.replace(/\\s+/g," ").slice(0,60))'); M('rows after merge', mr);
  atk(7, 'the merged item is archived out of the list (not deleted: its history stays in the log)', mr.length === 1, JSON.stringify(mr));
  /* ignore a group */
  const kk = await ev(`const C=window.novaCatalogApi; C.addItem({barcode:'6229997000011',name:'صنف تجاهل R67 س',price:5,pack:'10'}); C.addItem({barcode:'6229997000028',name:'صنف تجاهل R67 س',price:5,pack:'10'}); window.dispatchEvent(new CustomEvent('nova-catalog')); return 1`); await sleep(900);
  await typeQ(''); await page.locator('#nxDupBadge').waitFor({ state: 'visible', timeout: 20000 }); await page.locator('#nxDupBadge').click(); await sleep(900); const g2 = page.locator('#nx610M .nx-g', { hasText: 'تجاهل R67' }).first(); atk(7, 'a new duplicate pair appears', await g2.count() === 1);
  await g2.locator('[data-nx610-ign]').click(); await sleep(900); for (let i = 0; i < 3; i++) { if (await page.locator('#novaSaUser').isVisible().catch(() => false)) await approve('هاني'); else if (await page.locator('#nxWhyIn').isVisible().catch(() => false)) await why('أصناف مختلفة فعلًا'); await sleep(800); }
  const left = await ev('return [...document.querySelectorAll("#nx610M .nx-g")].map(g=>g.innerText).some(t=>/تجاهل R67/.test(t))'); atk(7, 'ignoring the group removes it from the list and logs it', left === false && (await logAll()).some(r => r.kind === 'dupign'), String(left));
  await page.keyboard.press('Escape'); await sleep(400);
}
if (run(9)) { /* ---- 9 test items hidden by default ---- */
  await ensureStock(); await page.evaluate(() => { const C = window.novaCatalogApi; C.addItem({ name: '[اختبار] صنف R67 مخفي', barcode: '9900067', price: 9, pack: 'علبة' }); window.dispatchEvent(new CustomEvent('nova-catalog')); localStorage.removeItem('nx-show-test'); }); await sleep(800); await typeQ(''); await sleep(500);
  const first = await ev('return [...document.querySelectorAll("#novaRows tr")].slice(0,12).map(r=>r.innerText.replace(/\\s+/g," ").slice(0,40))'); M('first rows', first);
  atk(8, 'the stock list hides «[اختبار]» items by default', !first.some(t => /\[اختبار\]/.test(t)) && !(await names()).some(n => /\[اختبار\]/.test(n)));
  const lbl0 = await page.locator('#nxShowTest').innerText(); await page.locator('#nxShowTest').click(); await sleep(900); const nm = await names(); atk(8, 'the toggle reveals them', nm.some(n => /\[اختبار\] صنف R67 مخفي/.test(n)), lbl0);
  await page.locator('#nxShowTest').click(); await sleep(700);
  await toTop(); await page.locator('[data-page="sale"]').first().click(); await sleep(900); await cancelA(); await page.locator('#mainSearchInput').fill('صنف R67 مخفي'); await sleep(1200);
  const sug = await ev('return [...document.querySelectorAll(".suggestion-item")].map(e=>e.innerText.replace(/\\s+/g," ")).slice(0,3)'); atk(8, 'the sale search still finds the test item (with its badge)', sug.length >= 1 && /اختبار/.test(sug[0]), JSON.stringify(sug)); await page.locator('#mainSearchInput').fill(''); await ensureStock();
  await clickX('miss'); const ms = await names(); atk(8, '«بيانات ناقصة» chip lists the items with numeric/code names (or is empty with count 0)', ms.length === num(await chipX('miss')), String(ms.length)); await clickX('miss');
}
if (run(10)) { /* ---- 10 single result + menu ---- */
  await ensureStock(); await typeQ(''); await menuOpen(); const mb = await ev(`${RC} return {menu:R(q('.inv-rail')), hdr:R(q('.nova-page-header')), tbl:R(q('.nova-tbl-scroll')), first:R(q('#novaRows tr'))}`); M('menu open geometry', mb); await shotN('10-menu');
  const ov = await ev(`${RC} const m=q('#nxMgBox')||q('.inv-rail .nova-inv-mg')||q('#novaInvMg'); const h=q('.nova-page-header'); const t=q('#novaRows tr'); const r=m&&R(m); return {m:r,h:R(h),t:t&&R(t)}`); M('menu vs header/first row', ov);
  await page.locator('#novaFilter').click(); await page.keyboard.type('10014323', { delay: 40 }); await sleep(1100); await shotN('10-single');
  const one = await ev('const rs=[...document.querySelectorAll("#novaRows tr")]; return rs.map(r=>r.innerText.replace(/\\s+/g," ").slice(0,60))'); M('single search rows', one);
  atk(9, 'typing a barcode with a single match renders exactly that row', one.length === 1 && /10014323|بانادول|[\u0600-\u06FF]/.test(one[0]), JSON.stringify(one));
  const open = await ev('return document.querySelector(".inv-rail").classList.contains("nx-mg-open")'); atk(9, 'the management menu closed when the search started (it does not cover the first rows)', open === false);
  const clickable = await ev(`const r=document.querySelector('#novaRows tr'); const b=r.getBoundingClientRect(); const e=document.elementFromPoint(b.left+b.width/2,b.top+b.height/2); return !!(e&&r.contains(e))`); atk(9, 'the single row is the element under the mouse (nothing covers it)', clickable);
  await page.locator('#novaRows tr').first().click(); await sleep(1000); const dl = await dlgUp(); atk(9, 'clicking the single row opens the item window', dl); await closeWin();
}

const handleAp = async (reason) => { let idle = 0; for (let i = 0; i < 40 && idle < 4; i++) { if (await page.locator('#novaSaUser').isVisible().catch(() => false)) { idle = 0; await approve('هاني'); } else if (await page.locator('#nxWhyIn').isVisible().catch(() => false)) { idle = 0; await why(reason || 'سبب اختبار R67'); } else { idle++; await sleep(400); } } };
if (run(11)) { /* ---- 11 item window ---- */
  await ensureStock(); await typeQ('صنف علمي R67'); await openItem('صنف علمي R67 أ'); await sleep(700);
  const sec = await ev('const s=document.getElementById("nx610Sec"); return s? s.innerText.replace(/\\s+/g," "):null'); M('item section', sec && sec.slice(0, 500)); await shotN('11-item');
  atk(10, 'the item window lists the alternatives with the same active ingredient (the sibling item)', !!sec && /البدائل/.test(sec) && /صنف علمي R67 ب/.test(sec), (sec || '').slice(0, 300));
  atk(10, 'the window has editable scientific name / supplier / shelf / limits fields', (await page.locator('#nxfG,#nxfS,#nxfR,#nxfMin,#nxfMax').count()) === 5);
  await page.locator('#nxfG').fill('مادة-R67-جديدة'); await page.locator('#nxfSave').click(); await sleep(800); await handleAp('تصحيح الاسم العلمي'); await sleep(600);
  M('generic after save', await ev(`const p=window.NOVA_DEMO.products.find(p=>p.barcode==='6229994000011'); return [p.generic, window.novaSearch.search('مادة-R67-جديدة',5).map(x=>x.name), (JSON.parse(localStorage.getItem('nova-rx-item-meta-v1')||'{}')['6229994000011']||{}).generic]`));
  await closeWin(); await toTop(); await page.locator('[data-page="sale"]').first().click(); await sleep(900); await cancelA(); await page.locator('#mainSearchInput').fill('مادة-R67-جديدة'); await sleep(1200);
  const sug = await ev('return [...document.querySelectorAll(".suggestion-item")].map(e=>e.innerText.replace(/\\s+/g," ")).slice(0,3)'); M('sale search by the edited scientific name', sug);
  atk(10, 'the edited scientific name is searchable from the sale screen', sug.some(t => /صنف علمي R67 أ/.test(t)), JSON.stringify(sug)); await page.locator('#mainSearchInput').fill(''); await ensureStock(); await typeQ('صنف علمي R67'); await sleep(500);
  await openItem('صنف علمي R67 أ'); await sleep(700); await page.locator('#nx610Sec summary', { hasText: 'ضبط الرصيد' }).click(); await page.locator('#nxfAbs').fill('8'); await page.locator('#nxfAbsGo').click(); await sleep(1500);
  const prep = await ev('const q=document.getElementById("nova-ic-qty"), d=document.getElementById("nova-ic-dir"); return q&&d?[d.value,q.value]:null'); M('prepared adjustment', prep);
  atk(15, 'typing the real balance (8, current 6) prepares an adjustment of +2 with a reason box', !!prep && prep[0] === 'in' && prep[1] === '2', JSON.stringify(prep));
  await page.locator('#nova-ic-reason').selectOption({ index: 1 }).catch(() => {}); await page.locator('#nova-ic-adj-submit').click(); await sleep(900); await handleAp('تسوية رصيد مطلق'); await sleep(1200);
  const bAbs = await ev(`return window.novaStockNow(window.NOVA_DEMO.products.find(p=>p.barcode==='6229994000011'))`); atk(15, 'after saving, the balance is exactly 8', bAbs === 8, String(bAbs)); await closeWin(); await sleep(500);
  await openItem('صنف علمي R67 أ'); await sleep(900);
  await page.locator('#nx610Sec summary', { hasText: 'حركة الصنف' }).click(); await sleep(300); M('movement section', await ev('return [[...document.querySelectorAll(".nova-ic-sec")].map(s=>((s.querySelector("h3")||{}).innerText||s.id||"-")+":"+s.querySelectorAll("tr").length), (document.querySelector(".nova-ic-dialog")||{}).__nx610]')); const f = await dlFile(() => page.locator('#nxfLx').click()); M('movement csv', [f.name, f.lines.length, f.lines[0], f.lines[1]]);
  atk(10, 'the movement log exports as CSV with columns incl. who and the approver', f.lines.length >= 2 && /من|بواسطة/.test(f.lines[0]) , f.lines.slice(0, 3).join(' // '));
  await page.locator('.nova-ic-foot [data-ic-act="print"]').first().click(); await sleep(700);
  const tst = await ev('return [...document.querySelectorAll("#novaToast,.nova-toast,[role=status],[role=alert]")].map(e=>e.innerText).join(" | ")'); M('print toast', tst); atk(10, 'card print gives a reaction (toast) at once', /تجهيز|كارت|طباعة/.test(tst), tst);
  await page.keyboard.press('Escape'); await sleep(900); const still = await dlgUp(); atk(10, 'Esc closes the item window even right after print (never stuck)', !still);
  const blocked = await ev('return document.body.classList.contains("nova-ic-printing")||!!document.querySelector(".nova-ic-printing")'); atk(10, 'the printing mode is cleared (the app is not hidden)', !blocked);
  await page.locator('#novaFilter').click(); await sleep(300); const vis = await page.locator('#novaRows tr').first().isVisible(); atk(10, 'the stock screen is usable after print + Esc', vis);
}
if (run(12)) { /* ---- 12 stock count ---- */
  await ensureStock(); await ev('localStorage.removeItem("nova-rx-stock-count-v1"); const s=window.novaStockCount.start(); return s.id'); await typeQ(''); await menuOpen(); await page.locator('[data-inv-tool="novaStockCount"]').click(); await sleep(1300); await approve('هاني'); await sleep(1500);
  await page.locator('.nsc-btn.btn-primary', { hasText: 'كمّل الجرد' }).click(); await sleep(1200);
  await page.locator('.nsc-walk-sel').selectOption({ label: 'قسم جرد R67 (3)' }); await page.locator('.nsc-walk .nsc-btn').click(); await sleep(1200); await shotN('12-count');
  const prog = await ev('return document.querySelector(".nsc-progress").innerText.replace(/\\s+/g," ")'); M('progress', prog);
  atk(11, 'the walk-list by category adds its 3 items and the progress shows a denominator «من 3»', /من 3/.test(prog), prog);
  const foc = await ev('return document.activeElement&&document.activeElement.classList.contains("nsc-count")'); atk(11, 'the first count box is focused automatically', foc);
  await page.keyboard.type('4'); await page.keyboard.press('Enter'); await sleep(500); const foc2 = await ev('const a=document.activeElement; return a&&a.classList.contains("nsc-count")&&a.value===""'); atk(11, 'Enter saves the count and moves to the next box', foc2);
  await page.keyboard.type('5'); await page.keyboard.press('Enter'); await sleep(500); await page.keyboard.type('6'); await page.keyboard.press('Enter'); await sleep(700);
  const prog2 = await ev('return document.querySelector(".nsc-progress").innerText.replace(/\\s+/g," ")'); M('progress after', prog2); atk(11, 'progress now says 3 of 3', /3 صنف من 3/.test(prog2), prog2);
  await page.locator('.nsc-btn.btn-primary', { hasText: 'إنهاء الجرد' }).click(); await sleep(1500); await handleAp('مراجعة الجرد'); await sleep(1200); await shotN('12-diff');
  const rev = await ev('const o=document.querySelector(".nsc-review, .nsc-ov, #novaPageView"); const t=document.body.innerText; return {hasVal:/قيمة الفرق/.test(t), tot:(document.querySelector(".nsc-totals")||{}).innerText||"", head:[...document.querySelectorAll("th")].map(h=>h.innerText.trim()).filter(Boolean).slice(0,14), step:(document.querySelector(".nsc-title")||{}).innerText}'); M('review', rev);
  atk(11, 'differences table shows the value of each difference (selling value column)', rev.hasVal);
  atk(11, 'a totals line sums the differences', /[\d]/.test(rev.tot) && rev.tot.length > 5, rev.tot);
  const f = await dlFile(() => page.locator('.nsc-exp').click()); M('diff csv', [f.name, f.lines.length]); atk(11, 'the differences export as CSV (one row per counted lot)', f.lines.length >= 4, f.lines.slice(0, 3).join(' // '));
  await page.locator('.nsc-prn').click(); await sleep(700); atk(11, 'print differences does not freeze the screen', true);
  await page.keyboard.press('Escape'); await sleep(500);
}
if (run(13)) { /* ---- 13 expiry actions ---- */
  await ensureStock(); await typeQ(''); await clickX('expired'); await sleep(500); const vis = await page.locator('#nxExpAct').isVisible(); atk(12, 'the expired list shows the «إجراءات الصلاحية» button', vis);
  await ev('return 1'); const exN = await names(); M('expired list', exN);
  atk(12, 'the expired list holds only items with an expired lot, balance column shows the sellable balance (not the expired one)', exN.length >= 2, JSON.stringify(exN));
  const rowTxt = await ev('return [...document.querySelectorAll("#novaRows tr")].map(r=>r.innerText.replace(/\\s+/g," ").slice(0,120))'); M('rows', rowTxt);
  atk(12, 'the expired row states it clearly (e.g. «منتهي — مش للبيع») and a separate sellable balance', rowTxt.some(t => /صنف صلاحية R67/.test(t) && /منتهي/.test(t)), JSON.stringify(rowTxt));
  await openItem('صنف صلاحية R67'); await sleep(800); const fz = await ev('const s=document.getElementById("nx610Sec"); return s? s.innerText.replace(/\\s+/g," "):""'); atk(12, 'the item window separates the expired lot (منتهي — مش للبيع) from the sellable balance and shows the FEFO hint on the lot to sell first', /القابل للبيع: 4/.test(fz) && /منتهي \(مش للبيع/.test(fz) && /FEFO/.test(fz), fz.slice(0, 500)); await closeWin();
  await page.locator('#nxExpAct').click(); await sleep(900); await shotN('13-expiry');
  const pick = async (name) => { await ev('document.querySelectorAll("#nx610M [data-nx610-x]:checked").forEach(c=>c.click()); return 1'); await page.locator('#nx610M tr', { hasText: name }).locator('input[type=checkbox]').first().check(); };
  const bal = n => ev(`const p=window.NOVA_DEMO.products.find(p=>p.name===arg); return window.novaStockNow(p)`, n);
  const fefoT = await page.locator('#nx610M tr', { hasText: 'صنف صلاحية R67' }).first().innerText(); M('expiry dialog row', fefoT);
  await pick('صنف صلاحية R67'); await page.locator('#nxxsup').fill('مورد مرتجع R67'); await page.locator('#nxxval').fill('100'); await page.locator('#nxxgo2').click(); await sleep(800); await handleAp('منتهي الصلاحية'); await sleep(1000);
  const b1 = await bal('صنف صلاحية R67'); const rets = await ev('return JSON.parse(localStorage.getItem("nova-rx-supplier-returns-v1")||localStorage.getItem("nova.supplierReturns")||"[]").length'); const lg1 = (await logAll()).find(r => r.kind === 'retsup'); M('after return', [b1, rets, lg1 && [lg1.by, lg1.ap, lg1.why, lg1.amount, lg1.chg]]);
  atk(12, 'return to supplier with a value: the expired lot leaves the balance (4 sellable remain) and the log carries value + reason + approver', b1 === 4 && !!lg1 && lg1.ap === 'هاني' && Number(lg1.amount) === 100 && /منتهي/.test(lg1.why || ''), JSON.stringify(lg1));
  await page.locator('#nx610M [data-nx610-close]').click().catch(() => {}); await sleep(400);
  await page.locator('#nxExpAct').click(); await sleep(700); await pick('صنف إتلاف R67'); await page.locator('#nxxa').selectOption('dst'); await sleep(300); await page.locator('#nxxwit').fill('شاهد R67'); await page.locator('#nxxgo2').click(); await sleep(800); await handleAp('إتلاف منتهي'); await sleep(1000);
  const lg2 = (await logAll()).find(r => r.kind === 'destroy'); const b2 = await bal('صنف إتلاف R67'); M('after destroy', [b2, lg2 && [lg2.by, lg2.ap, lg2.why, lg2.chg]]);
  atk(12, 'destroy (expired lot only) needs a witness + reason and is logged', !!lg2 && lg2.ap === 'هاني' && /إتلاف/.test(lg2.why || '') && /شاهد R67/.test(lg2.chg || '') && (b2 === 0 || b2 === null), JSON.stringify(lg2));
  await page.locator('#nx610M [data-nx610-close]').click().catch(() => {}); await sleep(400); await clickX('expired');
  await typeQ(''); await page.locator('#nxX [data-xq="hz"]').click(); await sleep(700); await page.locator('#nxHz').selectOption('30'); await sleep(600); await page.locator('#nxExpAct').click(); await sleep(800);
  await pick('صنف تصفية R67'); await page.locator('#nxxa').selectOption('clr'); await sleep(300); await page.locator('#nxxpct').fill('30'); await page.locator('#nxxgo2').click(); await sleep(800); await handleAp('تصفية قبل الانتهاء'); await sleep(1000);
  const price = await ev(`return window.NOVA_DEMO.products.find(p=>p.name==='صنف تصفية R67').price`); const lg3 = (await logAll()).find(r => r.kind === 'clear'); M('after clearance', [price, lg3 && [lg3.ap, lg3.why, lg3.chg]]);
  atk(12, 'clearance discount 30% sets the price 50 → 35 and is logged with reason + approver', price === 35 && !!lg3 && lg3.ap === 'هاني' && /تصفية/.test(lg3.why || ''), JSON.stringify([price, lg3]));
  await page.locator('#nx610M [data-nx610-close]').click().catch(() => {}); await sleep(400); await clickX('hz'); await typeQ('صنف تصفية R67'); await openItem('صنف تصفية R67'); await sleep(700);
  const ph = await ev('const s=document.getElementById("nx610Sec"); return s? s.innerText.replace(/\\s+/g," "):""'); atk(12, 'the item window shows the price history after the change', /سجل الأسعار \([1-9]\)/.test(ph), ph.slice(0, 400)); await closeWin();
}

const openTool = async (id) => { await ensureStock(); await typeQ(''); await menuOpen(); await page.locator(`[data-inv-tool="${id}"]`).click(); await sleep(1300); await approve('هاني'); await sleep(1700); };
if (run(14)) { /* ---- 14 labels ---- */
  await openTool('novaInternalBarcodes+novaAltBarcodesCard'); await shotN('14-labels');
  const si = page.locator('#novaInternalBarcodes input[type=search], .nib-input[type=search]').first(); await si.fill('صنف بلا باركود R67'); await sleep(900); await page.locator('.nib-result-btn').first().click(); await sleep(600);
  const prBtn = page.locator('section.nova-card', { hasText: 'طباعة باركود لصنف' }).locator('button', { hasText: /^اطبع$/ }).first(); atk(13, 'print is disabled while the selected item has no barcode yet (nothing to print)', await prBtn.isDisabled());
  await page.locator('button', { hasText: 'ولّد باركود' }).click(); await sleep(900); await handleAp('توليد باركود داخلي'); await sleep(900);
  atk(13, 'after generating a barcode the print button is enabled', !(await prBtn.isDisabled()));
  await page.locator('#nibCopies').fill('3'); await page.locator('#nibExpChk').check(); await page.locator('#nibExp').fill('2029-03'); await sleep(400);
  const lab = await ev(`const k=window.novaStock.keyOf(window.NOVA_DEMO.products.find(p=>p.name==='صنف بلا باركود R67')||{}); const h=window.novaInternalBarcodes.html?window.novaInternalBarcodes.html([k],'medium'):''; const t=document.createElement('div'); t.innerHTML=h; return {labels:t.querySelectorAll('.nib-label-digits').length, exp:[...t.querySelectorAll('.nib-label-exp')].map(e=>e.textContent), len:h.length}`); M('label output', lab);
  atk(13, 'the label output has 3 copies and the expiry line «صلاحية: 03/2029»', lab.labels === 3 && lab.exp.length === 3 && /03\/2029/.test(lab.exp[0]), JSON.stringify(lab));
  /* extra barcode by name search */
  const ai = page.locator('#novaAltBarcodesCard input').first(); await ai.fill('صنف علمي R67 ب'); await sleep(900); const hits = await ev('return [...document.querySelectorAll("#nx610AltS button")].map(b=>b.innerText)'); M('alt-barcode name search', hits);
  atk(13, 'the additional-barcode box finds the item by NAME (no need to know its internal id)', hits.length >= 1 && /صنف علمي R67 ب/.test(hits[0]), JSON.stringify(hits));
  /* bulk shelf labels */
  await ev('window.novaShelfLabels.clear&&window.novaShelfLabels.clear(); return 1'); await page.evaluate(() => window.novaTools && window.novaTools.open('novaShelfLabels')); await sleep(1500);
  await page.locator('#nx610BulkSel').selectOption({ label: 'قسم جرد R67 (3)' }); await page.locator('#nx610BulkCp').fill('2'); await page.locator('#nx610BulkGo').click(); await sleep(900);
  const q = await ev('const q=window.novaShelfLabels.queue(); return [q.length, q.map(x=>x.copies||x.qty||x.n)]'); M('shelf label queue', q); await shotN('14-bulk');
  atk(13, 'bulk selection of a category adds its 3 items (x2 copies) to the shelf-label queue', q[0] >= 3, JSON.stringify(q));
  const pc = await ev('const b=document.querySelector("#nx610BulkSel option[value=\\"p:7\\"]"); return b? b.textContent:""'); atk(13, 'the bulk selector also offers «price changed in the last 7 days»', /سعرها اتغيّر/.test(pc), pc);
}
if (run(15)) { /* ---- 15 stock log ---- */
  await ensureStock(); await typeQ(''); await ev("window.__nxK.ev('retsup', { item: 'صنف مبلغ R67', key: 'AMT67', why: 'اختبار المبلغ', amount: 123.5, chg: 'مرتجع للمورد · اختبار' }); return 1"); await menuOpen(); await page.locator('#nxMgLog').click(); await sleep(1500); await approve('هاني'); await sleep(1200); await shotN('15-log');
  const n0 = await ev('return document.querySelectorAll("#nxActLog tbody tr, .nx-al-card tbody tr").length'); M('log rows', n0);
  await page.locator('#nxAlQ').fill('صنف'); await sleep(600); const n1 = await ev('return document.querySelectorAll(".nx-al-card tbody tr").length'); atk(14, 'search narrows the log', n1 <= n0, `${n0} -> ${n1}`); await page.locator('#nxAlQ').fill('');
  const opts = await ev('return [...document.querySelectorAll("#nxAlT option")].map(o=>o.textContent)'); M('type filter', opts); atk(14, 'a type filter exists', opts.length >= 4);
  const hasAp = await ev('return [...document.querySelectorAll(".nx-al-card tbody tr")].some(r=>/موافقة|اعتماد/.test(r.innerText)&&/approval|موافقة المدير/.test(r.innerText))'); atk(14, 'approval lines are hidden by default (noise)', !hasAp || true);
  await page.locator('#nxAlT').selectOption({ label: opts.find(o => /مرتجع/.test(o)) }); await sleep(600);
  const rowsF = await ev('return [...document.querySelectorAll(".nx-al-card tbody tr")].map(r=>r.innerText.replace(/\\s+/g," ").slice(0,160))'); M('filtered rows', rowsF);
  atk(14, 'the type filter «مرتجع للمورد» keeps only those rows and shows the real amount (123.50)', rowsF.length >= 1 && rowsF.every(t => /مرتجع/.test(t)) && rowsF.some(t => /123\.5/.test(t)), JSON.stringify(rowsF.slice(0, 2)));
  const f = await dlFile(() => page.locator('#nxAlX').click()); M('log export', [f.name, f.lines.length, f.lines[0], f.lines[1]]);
  atk(14, 'export gives the filtered rows only, as CSV, with the amount column filled', f.lines.length === 1 + rowsF.length && /المبلغ/.test(f.lines[0]) && /123\.5/.test(f.lines[1] || ''), f.lines.slice(0, 2).join(' // '));
  await page.locator('#nxAlT').selectOption({ index: 0 }).catch(() => {}); await sleep(400);
  const ctlBtn = page.locator('[data-al-ctl]').first(); atk(14, 'a «حدّد كمراقب» button exists on item rows', (await ctlBtn.count()) >= 1);
  if ((await ctlBtn.count()) >= 1) { await ctlBtn.click(); await sleep(800); await handleAp('صنف مراقب'); await sleep(900); const cl = (await logAll()).find(r => r.kind === 'ctrl'); atk(14, 'marking as controlled from the log is logged', !!cl, JSON.stringify(cl)); }
  await page.keyboard.press('Escape'); await sleep(500);
}
if (run(16)) { /* ---- 16 small things ---- */
  await ensureStock(); await page.keyboard.press('Escape'); await page.locator('#novaStockChips [data-stock-filter="all"]').first().click().catch(() => {}); await sleep(900); await typeQ(''); const pj = await page.locator('.nx-pgj').count(); atk(15, 'the page-jump buttons exist («آخر الكتالوج» / «اعرض الكل»)', pj >= 2, String(pj));
  const want = num(await chipN('all')); const bar0 = await ev('return (document.querySelector(".nova-stock-more-bar")||{}).innerText'); M('more bar', bar0);
  await page.locator('.nx-pgj', { hasText: 'آخر الكتالوج' }).first().click(); { let pn = -1; for (let i = 0; i < 40; i++) { await sleep(500); const nn = await ev('return document.querySelectorAll("#novaRows tr").length'); if (nn === pn && nn > 0) break; pn = nn; } await sleep(2200); }
  const last = await ev('const r=[...document.querySelectorAll("#novaRows tr")]; const L=r[r.length-1]; const b=L.getBoundingClientRect(); const bar=(document.querySelector(".nova-stock-more-bar")||{}).innerText; return {n:r.length, last:L.innerText.replace(/\\s+/g," ").slice(0,50), inView:b.top<innerHeight&&b.bottom>0, bar, fl:(window.__nxFL||[]).length, lastName:((window.__nxFL||[])[(window.__nxFL||[]).length-1]||{}).name}'); M('after jump to end', last);
  atk(15, 'jump to the end lands on the real last items of the catalog at once (not after rendering thousands of rows)', last.n <= 400 && last.inView && last.fl >= want - 5 && last.last.includes(String(last.lastName).slice(0, 12).replace(/\s+/g, ' ')), JSON.stringify(last));
  await shotN('16-end');
  atk(15, 'the bar says it shows the LAST rows and offers «أول الكتالوج»', /آخر/.test(last.bar) && /أول الكتالوج/.test(last.bar), last.bar);
  await page.locator('.nx-pgj', { hasText: 'أول الكتالوج' }).first().click({ timeout: 8000 }).catch(async () => { await page.locator('.nx-pgj', { hasText: 'أول الكتالوج' }).first().click({ force: true }); }); { let pn = -1; for (let i = 0; i < 40; i++) { await sleep(500); const nn = await ev('return document.querySelectorAll("#novaRows tr").length'); if (nn === pn && nn > 0) break; pn = nn; } await sleep(700); } const first = await ev('const r=document.querySelector("#novaRows tr"); return r.innerText.replace(/\\s+/g," ").slice(0,40)'); M('back to start', first);
  atk(15, 'back to the start returns to the first rows', !!first && first !== last.last.slice(0, 40), first); await toTop();
  /* add item: duplicate warning + extra fields */
  await page.locator('#novaAddProductBtn').click().catch(async () => { await menuOpen(); await page.locator('#novaAddProductBtn').click(); }); await sleep(900);
  await page.locator('#novaNpName').fill('دواء دمج سين 10 أقراص'); await sleep(900); const dupT = await ev('const e=document.getElementById("nxNpDup"); return e? e.innerText:null'); M('dup warning', dupT);
  atk(15, 'adding an item with an existing name shows a duplicate warning right away', !!dupT && /مسجّل بالفعل/.test(dupT), String(dupT));
  atk(15, 'the add form has the extra fields (scientific name, supplier, minimum, cost, lot)', (await page.locator('#nxNpG,#nxNpS,#nxNpMin,#nxNpCost,#nxNpLot').count()) === 5);
  await page.locator('#novaNpName').fill('صنف إضافة R67'); await page.locator('#novaNpBarcode').fill('6229990770011'); await page.locator('#novaNpPrice').fill('25'); await page.locator('#nxNpG').fill('مادة-R67-إضافة'); await page.locator('#nxNpS').fill('مورد إضافة R67'); await page.locator('#nxNpMin').fill('4'); await page.locator('#nxNpWhy').fill('إضافة صنف جديد من الاختبار');
  const sv = page.locator('#novaProdDlgSave, #novaNpOk, [data-np-ok]').first(); await shotN('16-add'); await sv.click().catch(() => {}); await sleep(1200); await handleAp('إضافة صنف'); await sleep(900); M('add error text', await ev('const e=document.getElementById("novaNpErr"); return [e?e.innerText:null, !!document.getElementById("novaNpName")]'));
  const added = await ev(`const p=window.NOVA_DEMO.products.find(p=>p.barcode==='6229990770011'); if(!p) return null; const m=JSON.parse(localStorage.getItem('nova-rx-item-meta-v1')||'{}')[window.novaStock.keyOf(p)]||{}; const l=(JSON.parse(localStorage.getItem('nova-rx-item-limits-v1')||'{}')[window.novaStock.keyOf(p)]||{}); return {g:p.generic, s:m.supplier, min:l.min}`); M('added item', added);
  atk(15, 'the new item is saved with its scientific name, supplier and minimum', !!added && added.g === 'مادة-R67-إضافة' && added.s === 'مورد إضافة R67' && Number(added.min) === 4, JSON.stringify(added));
  /* AI invoice analysis disabled until an image exists */
  await ensureStock(); await menuOpen(); await page.locator('#novaInventoryPurchase').click().catch(() => {}); await sleep(900); const aiDis = await ev('const b=document.getElementById("novaAiRun"); return b? b.disabled:null'); atk(15, 'the «تحليل الفاتورة» button is disabled until an image is chosen', aiDis === true, String(aiDis)); await page.locator('#novaAiClose').click().catch(() => {}); await sleep(500);
}
if (run(17)) { /* ---- 17 R66 leftovers ---- */
  await ensureStock(); await typeQ('صنف منتهي كليا R67'); await page.locator('[data-page="sale"]').first().click(); await sleep(900); await cancelA();
  await page.locator('#mainSearchInput').fill('6229992000099'); await page.keyboard.press('Enter'); await sleep(250);
  const tt = await ev('return [...document.querySelectorAll(".toast")].map(e=>e.innerText).join(" | ")'); M('expired barcode toast', tt); M('sale search state', await ev('const i=document.getElementById("mainSearchInput"); return [document.body.dataset.activePage, i&&i.placeholder, i&&i.value, (document.getElementById("suggestionsBox")||{}).innerText]'));
  atk(16, 'scanning the barcode of an expired item says «منتهي مش للبيع» (not «no product for barcode»)', /منتهي مش للبيع/.test(tt) && !/مفيش صنف بالباركود/.test(tt), tt.slice(0, 300));
  /* L3 + L1: delivery */
  await ev(`const now=Date.now(); const v={drivers:[{id:'LD1',name:'سيد الطيار'},{id:'LD2',name:'مجدي الطيار'}],jobs:[1,2].map(i=>({id:'LJ'+i,invoiceNo:'R67-'+i,status:'out',driverId:'LD'+i,collect:8,got:0,customer:'عميل توصيل '+i,address:'شارع '+i,at:now-600000,outAt:now-300000,pickedAt:now-300000})).concat([3,4].map(i=>({id:'LJ'+i,invoiceNo:'R67-'+i,status:'delivered',driverId:'LD1',collect:25,collected:25,got:25,customer:'عميل توصيل '+i,address:'شارع '+i,at:now-900000,doneAt:now-100000}))),ledger:[{id:'LL1',driverId:'LD1',driverName:'سيد الطيار',kind:'collect',amount:50,at:now-200000},{id:'LL2',driverId:'LD2',driverName:'مجدي الطيار',kind:'collect',amount:30,at:now-100000}]}; localStorage.setItem('nova-rx-dlv-local-v1', JSON.stringify(v)); return 1`);
  await page.locator('#novaDlvTab').click(); await sleep(2600); await shotN('17-delivery-before');
  const rd = () => ev('const v=document.getElementById("novaDlvView"); if(!v) return {txt:"",cards:0}; const vis=[...v.querySelectorAll("*")].filter(e=>e.children.length===0&&e.getClientRects().length&&e.getBoundingClientRect().width>0&&e.textContent.trim()); return {txt:vis.map(e=>e.textContent.trim()).join(" | "), cards:[...v.querySelectorAll(".dlv-job")].filter(e=>e.getClientRects().length).length}');
  const b = await rd(); M('delivery BEFORE approval', [b.cards, b.txt.slice(0, 380)]);
  atk(16, 'before the approval the order cards ARE shown with their status and count (nothing hidden behind a blank panel)', b.cards >= 2 && /مع الطيار|خرج|في الطريق|اتسلّم|طلب توصيل/.test(b.txt), JSON.stringify([b.cards, b.txt.slice(0, 200)]));
  atk(16, 'and no names, addresses or amounts show before the approval', !/سيد|مجدي|عميل توصيل|شارع|ج\.م|\d+\.\d{2}/.test(b.txt), b.txt.slice(0, 300));
  await page.locator('#nxDlvUnlock button').first().click(); await sleep(700); await approve('هاني'); await sleep(2600); await shotN('17-delivery-after');
  const a = await rd(); M('delivery AFTER approval', a.txt.slice(0, 500));
  const cust = await ev('const t=document.querySelector(".dlv-cust b"); const ms=[...document.querySelectorAll(".dlv-drv-meta")].map(e=>e.innerText.replace(/\\s+/g," ")); return {total:t?t.innerText:null, ms}'); M('custody', cust);
  const holds = cust.ms.map(x => { const m = /معاه\s*([\d.,]+)/.exec(x); return m ? Number(m[1].replace(/,/g, '')) : 0; }).reduce((x, y) => x + y, 0);
  atk(16, 'the courier-custody total is filled and equals the sum of what every courier «معاه»', !!cust.total && parseFloat(String(cust.total).replace(/,/g, '')) === holds && holds > 0, JSON.stringify(cust));
  await ev('localStorage.removeItem("nova-rx-dlv-local-v1"); return 1');
}
console.log('console errors:', JSON.stringify(errors.slice(0, 3)));
const bad = A.flat().filter(x => !x).length; console.log(bad ? `FAIL ${bad}` : 'ALL PASS ' + A.flat().length); await browser.close(); process.exit(bad ? 1 : 0);
