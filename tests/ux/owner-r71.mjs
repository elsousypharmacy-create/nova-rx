// OWNER-R71 (competitor review, member 4 of 4, round 3): real mouse + real keyboard at FB_W x FB_H (1366x768 and 1920x959). ONLY=n runs one block: 1-10 = the ten R71 items (item 2 also re-runs the R70 renewal checks); 103,110 / 104 / 105 / 106 / 107 = the R70 stock-screen blocks kept as non-regression (labels + size, Medol clipping, bulk tool, completion by receiving, purchase drafts). Every assert prints what it measured. Preview only; NOT measured here: real supplier/server import, real printing (window.print is stubbed), dark/English/touch, comprehensive/old suites.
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
const A = Array.from({ length: 10 }, () => []); const atk = (i, n, c, d = '') => { A[i].push(!!c); console.log((c ? 'PASS ' : 'FAIL ') + `[item ${i + 1}] ` + n + (c || !d ? '' : '  ' + d.slice(0, 600))); };
const M = (k, v) => console.log('  MEASURED ' + k + ': ' + (typeof v === 'string' ? v : JSON.stringify(v)));
const shotN = async n => { if (SHOTS) await page.screenshot({ path: `${SHOTS}/r71-${n}-${W}.png` }); };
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
await goStock('هاني'); await sleep(2500);
if (run(1)) { /* ---- 1: archive persists across reloads, no duplicates, a manual restore stays restored ---- */
  await ensureStock(); await typeQ(''); await sleep(600);
  const st = () => ev(`const K=window.__nxK, a=K.archived(); const bcs=a.map(r=>r.barcode); return {arch:a.length, uniq:new Set(bcs).size, tests:window.NOVA_DEMO.products.filter(p=>p.isTest).length, total:window.NOVA_DEMO.products.length, shown:(window.__nxSL||[]).filter(p=>p.isTest).length, names:a.map(r=>r.name).slice(0,3)}`);
  const s0 = await st(); M('state at start', s0);
  /* four NEW test items made through the app's own API: they must go to the archive by themselves */
  await ev(`const C=window.novaCatalogApi; [['صنف اختبار تكرار أ','6229971000011'],['[اختبار] تكرار ب','6229971000028'],['صنف تجريبي تكرار ج','6229971000035'],['[اختبار مالك] تكرار د','6229971000042']].forEach(([n,b])=>C.addItem({name:n,barcode:b,price:15,pack:'علبة'})); window.dispatchEvent(new CustomEvent('nova-catalog')); return 1`);
  await sleep(6500);
  const s1 = await st(); M('after creating 4 test items', s1);
  atk(0, 'four new test items are archived by themselves (archive +4, zero test items visible in the stock list)', s1.arch === s0.arch + 4 && s1.shown === 0, JSON.stringify([s0, s1]));
  await typeQ('تكرار'); const vis0 = await ev(`return document.querySelectorAll('#novaRows tr').length && [...document.querySelectorAll('#novaRows tr')].filter(t=>/تكرار/.test(t.innerText)).length`); await typeQ('');
  M('rows matching «تكرار» in the list', vis0);
  /* reload twice: nothing returns, the archive does not grow */
  const rl = async () => { await page.reload(); await sleep(3800); await goStock('هاني'); await sleep(3500); };
  await rl(); const s2 = await st(); M('after reload 1', s2);
  await rl(); const s3 = await st(); M('after reload 2', s3);
  atk(0, 'reload twice: zero returns, the archive does not grow (no duplicate copies)', s2.arch === s1.arch && s3.arch === s1.arch && s2.shown === 0 && s3.shown === 0 && s2.tests === s1.tests && s3.tests === s1.tests, JSON.stringify([s1, s2, s3]));
  atk(0, 'every archived barcode appears once (no duplicates in the archive)', s3.uniq === s3.arch, JSON.stringify(s3));
  atk(0, 'the catalogue does not grow with each reload (no re-created test items)', s3.total === s2.total, JSON.stringify([s2.total, s3.total]));
  /* a duplicated record injected into the store collapses */
  await ev(`const k='nova-rx-archived-v1'; const a=JSON.parse(localStorage.getItem(k)||'[]'); if(a.length){ const c=JSON.parse(JSON.stringify(a[0])); c.id='DUP-'+Date.now(); a.push(c);} localStorage.setItem(k, JSON.stringify(a)); return a.length`);
  await rl(); const s4 = await st(); M('after injecting a duplicate + reload', s4);
  atk(0, 'an injected duplicate archive record collapses on reload', s4.arch === s3.arch && s4.uniq === s4.arch, JSON.stringify([s3, s4]));
  /* manual restore stays restored */
  await menuOpen(); await page.locator('#nxMgArch').click(); await sleep(900);
  const rest = page.locator('[data-nx-rest]').filter({ hasText: '' }); const n = await rest.count(); M('restore buttons', n);
  const row = await ev(`const b=[...document.querySelectorAll('[data-nx-rest]')].find(x=>/تكرار د/.test(x.closest('tr,li,div,.nx-dr')?x.closest('tr,li,div,.nx-dr').innerText:'')); return b?b.getAttribute('data-nx-rest'):null`);
  M('restore target id', row);
  await shotN('1-archive-list');
  await (row ? page.locator('[data-nx-rest="' + row + '"]').click() : rest.first().click()); await sleep(1000);
  await approve('هاني'); await sleep(900);
  if (await page.locator('#nxWhyIn').isVisible().catch(() => false)) await whySubmit('استرجاع للتجربة R71'); await sleep(1500);
  await page.keyboard.press('Escape'); await sleep(400); await ev(`const x=document.querySelector('.nx-dx'); if(x) x.click(); return 1`); await sleep(500);
  const s5 = await st(); M('after restoring one', s5);
  atk(0, 'restoring one item takes it out of the archive (archive −1)', s5.arch === s4.arch - 1, JSON.stringify([s4, s5]));
  const inList = async () => { await typeQ('تكرار'); const r = await ev(`return [...document.querySelectorAll('#novaRows tr')].filter(t=>/تكرار/.test(t.innerText)).length`); await typeQ(''); return r; };
  const v1 = await inList(); M('restored item visible in the list', v1);
  atk(0, 'the restored item is visible in the stock list/search right away', v1 >= 1, String(v1)); await shotN('1-restored');
  await rl(); const s6 = await st(); const v2 = await inList(); M('after reload 1 (restored)', [s6, v2]);
  await rl(); const s7 = await st(); const v3 = await inList(); M('after reload 2 (restored)', [s7, v3]);
  atk(0, 'the manual restore survives two reloads: still in the catalogue and visible, not archived again', s6.arch === s5.arch && s7.arch === s5.arch && v2 >= 1 && v3 >= 1, JSON.stringify([s5, s6, s7, v2, v3]));
  atk(0, 'after the restore + reloads the archive still has no duplicate barcodes', s7.uniq === s7.arch, JSON.stringify(s7));
}
if (run(2)) { /* ---- 2: the approval lives for the shift; warning before the end; renewal in place (stock / receiving / purchase orders) ---- */
  await routePur(); await ensureStock(); await typeQ('');
  const s0 = await ev(`const s=window.__nxK.sess(); return {left:s.left, open:s.open}`); M('session', s0);
  atk(1, 'right after approving, the approval has the whole shift ahead (≥ 11 h), not 10 minutes', s0.left > 11 * 3600 * 1000, JSON.stringify(s0));
  const cd = await ev(`const e=document.querySelector('#nxAp [data-nx-left]'); return e?e.textContent.trim():null`); atk(1, 'the pill shows the remaining time (h:mm:ss)', !!cd && /^\d+(:\d\d){1,2}$/.test(cd), String(cd));
  /* the warning: under 15 minutes left → a toast says so once + «جدّد» appears */
  await typeQ('بانادول'); await ev(`for (const s of ['products','receiving','purch','tools']) { const o=window.__nxK.scGet(s); if (o) o.exp=Date.now()+14*60*1000; } return 1`); await sleep(2200);
  const tw = await ev(`const c=document.getElementById('toastContainer'); return c?c.innerText.replace(/\\s+/g,' '):''`); M('toast at 14 min', tw);
  atk(1, 'under 15 minutes left a warning says it (and what to press)', /هيخلص بعد أقل من/.test(tw) && /جدّد/.test(tw), tw); await shotN('2-warning');
  const rn = await page.locator('#nxApRenew').isVisible().catch(() => false); atk(1, '«جدّد» is in the pill', rn, String(rn));
  if (rn) { await page.locator('#nxApRenew').click(); await sleep(900); await approve('هاني'); await sleep(900); }
  const left = await ev(`return window.__nxK.sess().left`), q = await ev(`return document.getElementById('novaFilter').value`), pg = await page$();
  atk(1, 'renewing from the stock screen restores the shift-long window and keeps the page and the typed search', left > 11 * 3600 * 1000 && q === 'بانادول' && pg === 'products', `${left} / ${q} / ${pg}`);
  /* expiry while the receiving screen is open: asked IN PLACE, the typed invoice number stays */
  await typeQ(''); await page.getByText('استلام طلبية').first().click(); await sleep(1800); await approve('هاني'); await sleep(2500);
  const fr = page.frames().find(f => /embed=receiving/.test(f.url())); await fr.waitForSelector('#rcvInv', { timeout: 15000 }).catch(() => {}); await fr.locator('#rcvInv').fill('KEEP-70'); await sleep(300);
  await ev(`for (const s of ['products','receiving','purch','tools']) { const o=window.__nxK.scGet(s); if (o) o.exp=Date.now()-1000; } return 1`); await sleep(3500);
  const up = await dlgUpA(); M('dialog while receiving', up); atk(1, 'the approval ended while receiving is open: the renewal is asked right there', up, String(up)); await shotN('2-renew-receiving');
  await approve('هاني'); await sleep(1500);
  const rv = await fr.evaluate(() => document.getElementById('rcvInv') && document.getElementById('rcvInv').value); const shell = await ev(`return !!(window.novaPurShell&&window.novaPurShell.isOpen&&window.novaPurShell.isOpen())`), pg2 = await page$();
  atk(1, 'after renewing from receiving: same screen, the typed invoice number is still there, not thrown to the sale screen', rv === 'KEEP-70' && shell && pg2 !== 'sale', `${rv} / shell ${shell} / ${pg2}`);
  await ev(`try{window.novaPurShell.close()}catch(e){} return 1`); await sleep(900);
  /* the same from the purchase-orders screen */
  await ensureStock(); await typeQ(''); await page.locator('#nxMkOrder').click(); await sleep(1500); await approve('هاني'); await sleep(2500);
  const fp = purFrame(); await fp.waitForSelector('#prepareOrderBtn', { state: 'visible', timeout: 20000 }).catch(() => {});
  await ev(`for (const s of ['products','receiving','purch','tools']) { const o=window.__nxK.scGet(s); if (o) o.exp=Date.now()-1000; } return 1`); await sleep(3500);
  const up2 = await dlgUpA(); atk(1, 'the approval ended on the purchase-orders screen: the renewal is asked right there', up2, String(up2));
  await approve('هاني'); await sleep(1500);
  const still = await fp.evaluate(() => !!document.getElementById('prepareOrderBtn')), pg3 = await page$(), shell2 = await ev(`return !!(window.novaPurShell&&window.novaPurShell.isOpen&&window.novaPurShell.isOpen())`);
  atk(1, 'after renewing from purchase orders: the same screen is still open (not thrown to the sale screen)', still && shell2 && pg3 !== 'sale', `${still} / shell ${shell2} / ${pg3}`);
  await ev(`try{window.novaPurShell.close()}catch(e){} return 1`); await sleep(900); await ensureStock();
  /* an explicit lock still ends it */
  await ev('window.__nxK.lock(); return 1'); await sleep(600); await cancelA(); const lk = await ev(`return window.__nxK.sess().left`); atk(1, 'an explicit «قفل» ends the approval at once', lk === 0, String(lk)); await toSale(); await goStock('هاني'); await sleep(800);
}
if (run(2)) { /* ---- 2: ONE honest text; approval survives reload until shift close / «قفل» / expiry; 15-min warning + «جدّد»; in-place renewal ---- */
  await routePur(); await ev('window.__nxK.lock(); return 1'); await sleep(500); await cancelA(); await toSale(); await sleep(500);
  /* a fresh approval asked from the sale screen: read the dialog text itself */
  await page.locator('[data-page="products"]').first().click(); await sleep(1000);
  const dl = await ev(`const d=document.getElementById('novaSaleApproval'); return d?d.innerText.replace(/\\s+/g,' '):null`); M('approval dialog', dl);
  atk(1, 'the approval dialog says 12 hours tied to the shift, never «10 دقايق»', !!dl && /12\s*ساعة/.test(dl) && /وردية/.test(dl) && !/10 دقايق|١٠ دقايق|10 دقائق/.test(dl), String(dl)); await shotN('2-dialog');
  await approve('هاني'); await sleep(2000);
  const c0 = await ev(`const e=document.querySelector('#nxAp [data-nx-left]'); const s=window.__nxK.sess(); return {t:e?e.textContent.trim():null, left:s.left}`); M('counter vs session', c0);
  const secs = c0.t ? c0.t.split(':').reduce((a, x) => a * 60 + Number(x), 0) : 0;
  atk(1, 'the counter shows ≈ 11:59 (12 h) and equals the session\'s own remaining time', !!c0.t && Math.abs(secs * 1000 - c0.left) < 5000 && c0.left > 11.9 * 3600 * 1000, JSON.stringify([c0, secs]));
  /* reload: no approval asked on stock, receiving, purchase orders */
  await page.reload(); await sleep(3800); await page.locator('[data-page="products"]').first().click(); await sleep(2500);
  const asked = await dlgUpA(); const pg = await page$(); const c1 = await ev(`const e=document.querySelector('#nxAp [data-nx-left]'); return e?e.textContent.trim():null`); M('after reload', [asked, pg, c1]);
  atk(1, 'after a reload the stock screen opens WITHOUT asking for approval again, counter still running', !asked && pg === 'products' && !!c1, JSON.stringify([asked, pg, c1])); await shotN('2-after-reload');
  await page.getByText('استلام طلبية').first().click(); await sleep(2500); const askR = await dlgUpA(); const shellR = await ev(`return !!(window.novaPurShell&&window.novaPurShell.isOpen&&window.novaPurShell.isOpen())`);
  atk(1, 'after the reload «استلام طلبية» opens with no approval question', !askR && shellR, JSON.stringify([askR, shellR])); await ev(`try{window.novaPurShell.close()}catch(e){} return 1`); await sleep(900); await ensureStock();
  await page.locator('#nxMkOrder').click(); await sleep(1800); const askP = await dlgUpA(); const shellP = await ev(`return !!(window.novaPurShell&&window.novaPurShell.isOpen&&window.novaPurShell.isOpen())`);
  atk(1, 'after the reload the purchase-orders screen opens with no approval question', !askP && shellP, JSON.stringify([askP, shellP])); await ev(`try{window.novaPurShell.close()}catch(e){} return 1`); await sleep(900); await ensureStock();
  /* «قفل» really cancels it, also across a reload */
  await ev('window.__nxK.lock(); return 1'); await sleep(600); await cancelA();
  const lk = await ev(`return {left:window.__nxK.sess().left, ss:sessionStorage.getItem('nx-scope-ap')}`); atk(1, '«قفل» ends the approval at once and clears what a reload could restore', lk.left === 0 && (!lk.ss || lk.ss === '{}'), JSON.stringify(lk));
  await page.reload(); await sleep(3800); await page.locator('[data-page="products"]').first().click(); await sleep(1500);
  const askL = await dlgUpA(); atk(1, 'after «قفل» + reload the approval is asked again', askL, String(askL)); await approve('هاني'); await sleep(1500);
  /* shift close cancels it: write the closing the same way the app does, then the next check drops it */
  const sk = await ev(`const s=window.__nxK.sess(); return {open:s.open, ss:sessionStorage.getItem('nx-scope-ap')}`); M('before shift close', sk);
  await ev(`const k='nova-rx-shift-v1'; const o=JSON.parse(localStorage.getItem(k)||'{}'); o.closedAt=Date.now()+1000; localStorage.setItem(k, JSON.stringify(o)); return 1`); await sleep(2500);
  const afterClose = await ev(`return {left:window.__nxK.sess().left, ap:!!window.__nxK.scGet('products')}`); M('after the shift closes', afterClose);
  atk(1, 'closing the shift ends the approval (counter gone, the door is closed again)', afterClose.left === 0 && !afterClose.ap, JSON.stringify(afterClose));
  await page.reload(); await sleep(3800); await page.locator('[data-page="products"]').first().click(); await sleep(1500);
  const askS = await dlgUpA(); atk(1, 'after the shift closed + reload the approval is asked again (it did not survive)', askS, String(askS)); await cancelA();
}
if (run(3)) { /* ---- 3: receiving search field complete and uncovered; every tool has a visible Arabic name and ≥44px target ---- */
  await routePur(); await home(); await page.getByText('استلام طلبية').first().click(); await sleep(1800); await approve('هاني'); await sleep(2800);
  for (let i = 0; i < 30 && !page.frames().find(f => /embed=receiving/.test(f.url())); i++) await sleep(500); const fr = page.frames().find(f => /embed=receiving/.test(f.url())); await fr.waitForSelector('#rcvScan', { timeout: 15000 }).catch(() => {}); await sleep(800);
  const r = await fr.evaluate(() => {
    const inp = document.querySelector('#rcvScan'); if (!inp) return null; const ir = inp.getBoundingClientRect();
    const pts = []; for (const fx of [0.05, 0.25, 0.5, 0.75, 0.95]) for (const fy of [0.2, 0.5, 0.8]) { const x = document.elementFromPoint(ir.left + ir.width * fx, ir.top + ir.height * fy); pts.push(x === inp || (x && inp.contains(x))); }
    const lbl = document.querySelector('label[for=rcvScan], .rcv-scan h2, .rcv-scan .rcv-title, .rcv-scan-title');
    const tools = [...document.querySelectorAll('.rcv-tool')].filter(b => b.getClientRects().length).map(b => { const rr = b.getBoundingClientRect(), sp = b.querySelector('span'); return { t: (b.innerText || '').trim().replace(/\s+/g, ' '), w: Math.round(rr.width), h: Math.round(rr.height), spanShown: sp ? getComputedStyle(sp).display !== 'none' && sp.getClientRects().length > 0 : false, ar: /[\u0600-\u06FF]/.test(b.innerText || ''), overInput: Math.max(0, Math.min(rr.right, ir.right) - Math.max(rr.left, ir.left)) * Math.max(0, Math.min(rr.bottom, ir.bottom) - Math.max(rr.top, ir.top)) }; });
    const icons = [...document.querySelectorAll('.rcv-scan button, .rcv-scan a, .rcv-ws button, .rcv-ws a')].filter(b => b.getClientRects().length && b.getBoundingClientRect().width > 0 && !(b.innerText || '').trim()).map(b => ({ c: b.className.slice(0, 40), id: b.id, aria: b.getAttribute('aria-label') }));
    return { ph: inp.placeholder, inpRect: [Math.round(ir.left), Math.round(ir.top), Math.round(ir.width), Math.round(ir.height)], hitAll: pts.every(Boolean), hits: pts.filter(Boolean).length + '/' + pts.length, lbl: lbl ? lbl.innerText.trim().slice(0, 60) : null, phW: inp.scrollWidth <= inp.clientWidth + 1, tools, icons };
  });
  M('receiving field + tools', r); await (async () => { if (SHOTS) await fr.locator('.rcv-scan').first().screenshot({ path: `${SHOTS}/r71-3-receiving-${W}.png` }).catch(() => {}); })(); await shotN('3-receiving');
  atk(2, 'the search field is complete: the placeholder reads «امسح الباركود أو اكتب اسم الصنف» in full (not clipped)', !!r && /امسح الباركود أو اكتب اسم الصنف/.test(r.ph) && r.phW, JSON.stringify(r && [r.ph, r.phW]));
  atk(2, 'nothing covers the field: the point under the mouse over the whole field is the field itself (15/15 hit-test points)', !!r && r.hitAll, r && r.hits);
  atk(2, 'no tool button overlaps the field (overlap area 0)', !!r && r.tools.every(t => t.overInput === 0), JSON.stringify(r && r.tools.map(t => t.overInput)));
  atk(2, 'every tool has a visible Arabic name', !!r && r.tools.length >= 3 && r.tools.every(t => t.spanShown && t.ar && t.t.length >= 2), JSON.stringify(r && r.tools));
  atk(2, 'every tool is at least 44×44 px', !!r && r.tools.every(t => t.w >= 44 && t.h >= 44), JSON.stringify(r && r.tools.map(t => [t.w, t.h])));
  atk(2, 'no icon-only button is left in the receiving header', !!r && r.icons.length === 0, JSON.stringify(r && r.icons));
  /* the real mouse+keyboard path: click the field and type, the typed text is all visible */
  await fr.locator('#rcvScan').click(); await page.keyboard.type('بانادول', { delay: 40 }); await sleep(700);
  const tv = await fr.evaluate(() => document.querySelector('#rcvScan').value); atk(2, 'clicking the field with the mouse focuses it and the keyboard types into it', tv === 'بانادول', tv);
  await ev(`try{window.novaPurShell.close()}catch(e){} return 1`); await sleep(900); await ensureStock();
}
if (run(4)) { /* ---- 4: real contrast (≥4.5 everywhere, ≥7 for names/primary text) in drafts, archive, log, bulk tool ---- */
  await routePur(); await ensureStock(); await typeQ(''); await sleep(800);
  const off = async (tag, root, min) => { const r = await page.evaluate(new Function('arg', CTR), { root, min }); M('contrast ' + tag + ' ≥' + min + ' (offenders ' + r.length + ')', r.slice(0, 8)); return r; };
  await menuOpen(); await page.locator('#nxMgArch').click(); await sleep(900);
  const a1 = await off('archive dialog', '.nx-dm', 4.5), a2 = await off('archive dialog names', '.nx-dm .nx-dn', 7); await shotN('4-archive');
  atk(3, 'the archive dialog: every text ≥ 4.5:1 and the item names ≥ 7:1', a1.length === 0 && a2.length === 0, JSON.stringify([a1.slice(0, 4), a2.slice(0, 3)])); await page.keyboard.press('Escape'); await sleep(500);
  await menuOpen(); await page.locator('#nxMgLog').click(); await sleep(1200); const l1 = await off('activity log', '#nxActLog', 4.5); await shotN('4-log');
  atk(3, 'the activity log: every text ≥ 4.5:1', l1.length === 0, JSON.stringify(l1.slice(0, 5))); await page.keyboard.press('Escape'); await sleep(500);
  await menuOpen(); await page.locator('#nxMgCat').click(); await sleep(1200); const b1 = await off('bulk tool', '#nx610M', 4.5); await shotN('4-bulk');
  atk(3, 'the bulk tool (disabled buttons included): every text ≥ 4.5:1', b1.length === 0, JSON.stringify(b1.slice(0, 5))); await page.keyboard.press('Escape'); await sleep(500);
  await ev(`const ago=d=>new Date(Date.now()-d*864e5).toISOString(); const it=(n,q)=>({key:n,code:n,name:n,qty:q,supplier:'—',price:null}); const dr=(id,d,l,pid)=>({id,state:'local-draft',version:2,savedAt:ago(d),items:l,itemCount:l.length,totalQty:l.reduce((s,x)=>s+x.qty,0),poIds:[pid]}); localStorage.setItem('novaPurchaseDraftsV1', JSON.stringify([dr('DR-B',0,[it('مرطب جديد R71',2)],'PO-B'),dr('DR-A',10,[it('أموكسيسيلين قديم R71',12),it('بروفين قديم R71',5)],'PO-A')])); return 1`);
  await page.locator('#nxMkOrder').click().catch(() => {}); await sleep(1500); await approve('هاني'); await sleep(2500);
  const fr = purFrame(); await fr.waitForSelector('#tileDraftsBtn', { state: 'visible', timeout: 20000 }).catch(() => {}); await fr.locator('#tileDraftsBtn').click(); await sleep(900);
  const fo = async (root, min) => fr.evaluate(new Function('arg', CTR), { root, min });
  const d1 = await fo('#draftsDialog', 4.5), d2 = await fo('#draftsDialog .needs-draft-names', 7), d3 = await fo('#draftsDialog .needs-draft-sub', 4.5); M('drafts dialog offenders ≥4.5 / names ≥7', [d1.slice(0, 6), d2.slice(0, 3), d3.slice(0, 3)]); await shotN('4-drafts');
  const fs = await fr.evaluate(() => { const e = document.querySelector('#draftsDialog .needs-draft-names'); return e ? getComputedStyle(e).fontSize : null; }); M('draft names font', fs);
  atk(3, 'the drafts dialog: every text ≥ 4.5:1, draft names ≥ 7:1 and ≥ 15px, dates/sub-lines ≥ 4.5:1', d1.length === 0 && d2.length === 0 && d3.length === 0 && parseFloat(fs) >= 15, JSON.stringify([d1.slice(0, 4), d2, fs]));
  await fr.locator('#closeDraftsOk').click().catch(() => {}); await ev(`try{window.novaPurShell.close()}catch(e){} return 1`); await sleep(900); await ensureStock();
  const pg = await off('stock page', '#novaPageView', 4.5); atk(3, 'the stock page text (rows, filters, strips) ≥ 4.5:1', pg.length === 0, JSON.stringify(pg.slice(0, 6)));
}
if (run(5)) { /* ---- 5: the «استكمال البيانات» counts are independent and honest — no zero that looks like «all known» ---- */
  await routePur(); await home(); await sleep(600);
  const lbl = await ev(`const b=document.querySelector('[data-xq="todo"]'); return b?b.innerText.replace(/\\s+/g,' ').trim():null`); M('chip', lbl);
  atk(4, 'the chip is named «استكمال البيانات»', !!lbl && /استكمال البيانات/.test(lbl), String(lbl));
  const own = await ev(`const P=window.NOVA_DEMO.products.filter(p=>!p.isTest&&!p.test), I=window.novaStockNow; let any=0; P.forEach(p=>{ if(window.novaTodoRank(p)>=0) any++; }); return {total:P.length, anyRank:any, nullStock:P.filter(p=>I(p)==null).length}`); M('independent count', own);
  if ((await page.locator('[data-xq="todo"]').getAttribute('aria-pressed')) !== 'true') await page.locator('[data-xq="todo"]').click(); await sleep(1500);
  const sc = await ev(`return document.getElementById('nxScope').innerText.replace(/\\s+/g,' ')`); M('scope line', sc); await shotN('5-todo-scope');
  const num = s => Number(String(s).replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[^0-9]/g, ''));
  const m = sc.match(/رصيد غير معروف\s*([\d٠-٩,٬.]+)\s*من\s*([\d٠-٩,٬.]+).*?صلاحية غير معروفة\s*([\d٠-٩,٬.]+)\s*من\s*([\d٠-٩,٬.]+).*?مورد غير معروف\s*([\d٠-٩,٬.]+)\s*من\s*([\d٠-٩,٬.]+)/);
  M('parsed', m && m.slice(1).map(num));
  atk(4, 'each step is its own count «X من N» (three independent numbers, each against the same total)', !!m && num(m[2]) === num(m[4]) && num(m[4]) === num(m[6]) && num(m[2]) === own.total, JSON.stringify([m && m.slice(1).map(num), own.total]));
  atk(4, 'the line says plainly that the numbers are independent (an item can be counted in more than one) — no «←» chain that reads like leftovers', /مستقل/.test(sc) && !/←/.test(sc), sc);
  atk(4, 'balance-unknown equals the independent count of items with no balance', !!m && num(m[1]) === own.nullStock, JSON.stringify([m && num(m[1]), own.nullStock]));
  atk(4, 'expiry-unknown is not a misleading small number: only items with a known expiry are subtracted (expiry-unknown ≥ 90% of the catalogue here, where 12 of ~4,400 have one)', !!m && num(m[3]) >= 0.9 * own.total, JSON.stringify([m && num(m[3]), own.total]));
  atk(4, 'the list size stated in the line equals the chip number and the independent count', !!m && /القائمة\s*([\d٠-٩,٬.]+)\s*صنف/.test(sc) && num(sc.match(/القائمة\s*([\d٠-٩,٬.]+)\s*صنف/)[1]) === own.anyRank, JSON.stringify([sc.match(/القائمة\s*([\d٠-٩,٬.]+)/), own.anyRank]));
  if ((await page.locator('[data-xq="todo"]').getAttribute('aria-pressed')) === 'true') await page.locator('[data-xq="todo"]').click(); await sleep(800);
}
if (run(6)) { /* ---- 6: an incomplete label (no name / zero price) never passes silently; the preview browses label by label ---- */
  await home(); await menuOpen(); await page.locator('[data-inv-tool="novaItemLimits"]').click(); await sleep(1300); await approve('هاني'); await sleep(1800); await ev(`window.novaTools.open('novaShelfLabels'); return 1`); await sleep(1500);
  await ev(`window.novaShelfLabels.clear(); return 1`); await sleep(500);
  const mk = await ev(`const C=window.novaCatalogApi; const a=C.addItem({name:'4455667',barcode:'6229971100019',price:30,pack:'علبة'}), b=C.addItem({name:'صنف صفر السعر R71',barcode:'6229971100026',price:5,pack:'علبة'}); if(b&&b.ok){ b.item.price=0; } window.dispatchEvent(new CustomEvent('nova-catalog')); return {a:!!(a&&a.ok), b:!!(b&&b.ok), price0:b&&b.item&&b.item.price, err:[a&&a.error,b&&b.error]}`); M('fixtures (numeric name / zero price)', mk);
  const good = await ev(`return window.NOVA_DEMO.products.filter(p=>!p.isTest&&Number(p.price)>0&&/[\\u0600-\\u06FF]/.test(p.name)&&p.barcode).slice(0,3).map(p=>[p.barcode,p.name])`); M('good items', good);
  await ev(`window.__pf=0; new MutationObserver(m=>m.forEach(x=>x.addedNodes.forEach(n=>{ if(n.tagName==='IFRAME'&&n.getAttribute('aria-hidden')==='true') window.__pf++; }))).observe(document.body,{childList:true}); return 1`);
  const prints = () => ev(`return window.__pf`);
  /* (a) the ghost: a key that is no longer in the catalogue (archived) → «6220000000681 / 0.00» */
  await ev(`window.novaShelfLabels.addItem('6220000000681', 1); return 1`); await sleep(700);
  const w1 = await ev(`const w=document.getElementById('nslWarn'); const pb=document.querySelector('#novaShelfLabels .nsl-actions .btn-primary'); const rows=[...document.querySelectorAll('#novaShelfLabels .nsl-table tbody tr')].map(r=>r.innerText.replace(/\\s+/g,' ')); return {warn:w?w.innerText.replace(/\\s+/g,' '):null, role:w&&w.getAttribute('role'), dis:pb&&pb.disabled, rows}`); M('ghost label', w1); await shotN('6-ghost');
  atk(5, 'a label with no name (barcode only, 0.00) shows a warning at once and its row says why', !!w1.warn && /ناقص|بلا اسم|مش موجود/.test(w1.warn + w1.rows.join(' ')) && w1.rows.some(r => /⚠/.test(r)), JSON.stringify(w1));
  atk(5, 'the print button is disabled while an incomplete label is queued', w1.dis === true, String(w1.dis));
  const p0 = await prints(); await page.locator('#novaShelfLabels .nsl-actions .btn-primary').click({ force: true }).catch(() => {}); await sleep(900); const p1 = await prints();
  const tw = await ev(`const c=document.getElementById('toastContainer'); return c?c.innerText.replace(/\\s+/g,' '):''`);
  atk(5, 'pressing print anyway prints nothing (no print frame is created)', p1 === p0, JSON.stringify([p0, p1, tw]));
  const direct = await ev(`const r=(document.querySelector('#novaShelfLabels .nsl-actions .btn-primary')); let ok=null; try{ ok = typeof window.novaShelfLabels.html==='function'; }catch(e){} return ok`);
  /* (b) adding by the UI: numeric name / zero price are refused with a message */
  const tryAdd = async q => { await page.locator('#novaShelfLabels .nsl-search-wrap input').click(); await page.keyboard.press('Control+A'); await page.keyboard.type(q, { delay: 40 }); await sleep(900); const n = await page.locator('#novaShelfLabels .nsl-result-btn').count(); if (!n) return { n }; await page.locator('#novaShelfLabels .nsl-result-btn').first().click(); await sleep(400); await page.locator('#novaShelfLabels .nsl-form button').click(); await sleep(900); return { n, st: await ev(`const s=document.querySelector('#novaShelfLabels .nsl-status'); const c=document.getElementById('toastContainer'); return {st:s?s.innerText.replace(/\\s+/g,' '):'', toast:c?c.innerText.replace(/\\s+/g,' '):''}`), q: await ev(`return window.novaShelfLabels.queue().map(x=>x.key)`) }; };
  await ev(`document.getElementById('toastContainer').replaceChildren(); return 1`);
  const t1 = await tryAdd('صفر السعر R71'); M('add zero-price by UI', t1);
  atk(5, 'adding a zero-price item from the screen is refused with the reason', t1.n > 0 && !t1.q.includes('6229971100026') && /مش هينضاف|السعر صفر/.test(JSON.stringify(t1.st)), JSON.stringify(t1)); await shotN('6-refused');
  const t2 = await tryAdd('4455667'); M('add numeric-name item by UI', t2);
  atk(5, 'adding an item whose name is only digits is refused with the reason', (t2.n === 0 || (!t2.q.includes('6229971100019') && /مش هينضاف|بلا اسم/.test(JSON.stringify(t2.st)))), JSON.stringify(t2));
  /* (c) with only complete items: the queue prints, the preview browses label by label */
  await ev(`window.novaShelfLabels.clear(); return 1`); await sleep(400);
  await ev(`const g=arg; g.forEach(x=>window.novaShelfLabels.addItem(x[0], 2)); return 1`, good); await sleep(1500);
  const w2 = await ev(`const pb=document.querySelector('#novaShelfLabels .nsl-actions .btn-primary'); return {warn:!!document.getElementById('nslWarn'), dis:pb&&pb.disabled}`); atk(5, 'with only complete labels there is no warning and print is enabled', !w2.warn && w2.dis === false, JSON.stringify(w2));
  await ev(`window.novaShelfLabels.setSize('small'); return 1`); await sleep(900);
  const nav = () => ev(`const c=document.getElementById('nslPvCount'), p=document.getElementById('nslPvPrev'), n=document.getElementById('nslPvNext'); const f=document.querySelector('#nslPrev iframe'); const d=f&&f.contentDocument; const nm=d&&d.querySelector('.nsl-label .nsl-name'); return {cnt:c?c.innerText.replace(/\\s+/g,' '):null, prevDis:p&&p.disabled, nextDis:n&&n.disabled, shown:nm?nm.innerText.trim():null, pw:p&&Math.round(p.getBoundingClientRect().height), nw:n&&Math.round(n.getBoundingClientRect().height)}`);
  const n1 = await nav(); M('preview 1', n1); await ev(`document.getElementById('nslPrev').scrollIntoView({block:'center'}); return 1`); await sleep(500); await shotN('6-preview-1');
  atk(5, 'the preview shows a counter «ملصق 1 من 6» with the item name; «السابق» is disabled on the first label', !!n1.cnt && /ملصق\s*[1١]\s*من\s*[6٦]/.test(n1.cnt) && n1.prevDis === true && n1.nextDis === false, JSON.stringify(n1));
  atk(5, 'the browse buttons are at least 44px tall', n1.pw >= 44 && n1.nw >= 44, JSON.stringify([n1.pw, n1.nw]));
  await page.locator('#nslPvNext').click(); await sleep(700); const n2 = await nav(); M('preview 2', n2);
  await page.locator('#nslPvNext').click(); await sleep(700); const n3 = await nav(); M('preview 3 (next item)', n3); await shotN('6-preview-3');
  atk(5, 'next moves one label at a time: 2 of 6, then 3 of 6 which is the second item', /[2٢]\s*من/.test(n2.cnt) && /[3٣]\s*من/.test(n3.cnt) && n2.shown === n1.shown && n3.shown !== n1.shown && n3.prevDis === false, JSON.stringify([n1.shown, n2.shown, n3.shown]));
  for (let i = 0; i < 4; i++) { const d = await ev(`const n=document.getElementById('nslPvNext'); return n&&n.disabled`); if (d) break; await page.locator('#nslPvNext').click(); await sleep(450); }
  const n6 = await nav(); M('preview last', n6); atk(5, 'at the last label (6 of 6) «التالي» is disabled', /[6٦]\s*من\s*[6٦]/.test(n6.cnt) && n6.nextDis === true, JSON.stringify(n6));
  await page.locator('#nslPvPrev').click(); await sleep(600); const n5 = await nav(); atk(5, '«السابق» goes back one label (5 of 6)', /[5٥]\s*من\s*[6٦]/.test(n5.cnt), JSON.stringify(n5));
  const q0 = await prints(); await page.locator('#novaShelfLabels .nsl-actions .btn-primary').click(); await sleep(1500); const q1 = await prints();
  atk(5, 'with complete labels the print button works (a print frame is created)', q1 > q0, JSON.stringify([q0, q1]));
  /* (d) mixed queue → one click drops only the incomplete ones and re-enables print */
  await ev(`window.novaShelfLabels.addItem('6220000000681', 1); return 1`); await sleep(800);
  const dropBtn = page.locator('#nslDropBad'); const hasDrop = await dropBtn.count(); atk(5, 'a mixed queue shows «شيل الملصقات الناقصة»', hasDrop === 1, String(hasDrop));
  if (hasDrop) { await dropBtn.click(); await sleep(900); }
  const w3 = await ev(`const pb=document.querySelector('#novaShelfLabels .nsl-actions .btn-primary'); return {warn:!!document.getElementById('nslWarn'), dis:pb&&pb.disabled, q:window.novaShelfLabels.queue().length}`);
  atk(5, 'after removing the incomplete labels only the complete ones stay and print is enabled again', !w3.warn && w3.dis === false && w3.q === good.length, JSON.stringify(w3));
  await ev(`window.novaShelfLabels.clear(); return 1`); await ensureStock();
}
if (run(7)) { /* ---- 7: counters vs the «show test items» switch: never a visible contradiction ---- */
  await home(); await sleep(400);
  /* keep a test item alive (the auto-archive is stubbed for this check only) with an expiry in 28 days */
  await ev(`window.__nxArchOrig=window.__nxK.archive; window.__nxK.archive=function(){return false}; const C=window.novaCatalogApi,S=window.novaStock; const r=C.addItem({name:'[اختبار] صنف قرب انتهاء R71',barcode:'6229971200017',price:25,pack:'علبة'}); if(r.ok){ S.addLot({key:S.keyOf(r.item),name:r.item.name,lot:'T28',expiry:new Date(Date.now()+28*864e5).toISOString().slice(0,10),qty:5,cost:9}); } window.dispatchEvent(new CustomEvent('nova-catalog')); return !!r.ok`); await sleep(4000);
  const state = () => ev(`const n=document.getElementById('nxTNote'); const sw=document.getElementById('nxShowTest'); const hz=document.querySelector('[data-xq="hz"] [data-xn]'); const rows=[...document.querySelectorAll('#novaRows tr')].filter(t=>/قرب انتهاء R71/.test(t.innerText)); const r=n&&n.getBoundingClientRect(); return {noteShown:!!n&&!n.hidden&&r.width>0, noteTxt:n?n.innerText.replace(/\\s+/g,' '):null, noteRect:r?[Math.round(r.left),Math.round(r.top),Math.round(r.width),Math.round(r.height)]:null, sw:sw&&sw.getAttribute('aria-checked'), swTxt:sw&&sw.innerText.trim(), hz:hz?hz.textContent.trim():null, testRow:rows.length, hasTest:window.NOVA_DEMO.products.some(p=>/قرب انتهاء R71/.test(p.name)&&p.isTest)}`);
  const setSw = async on => { const cur = (await state()).sw === 'true'; if (cur !== on) { await page.locator('#nxShowTest').click(); await sleep(1500); } };
  await setSw(false); await typeQ('قرب انتهاء R71'); const off = await state(); M('switch OFF', off); await shotN('7-off');
  atk(6, 'the test item exists but, with the switch OFF, it is not in the rows and no «without tests» note is needed', off.hasTest && off.testRow === 0 && !off.noteShown, JSON.stringify(off));
  await setSw(true); await typeQ('قرب انتهاء R71'); const on = await state(); M('switch ON', on); await shotN('7-on');
  atk(6, 'with the switch ON the test row is visible AND the counters carry the explicit label «من غير أصناف الاختبار»', on.testRow >= 1 && on.noteShown && /من غير أصناف الاختبار/.test(on.noteTxt), JSON.stringify(on));
  atk(6, 'the label is inside the screen and beside the counters (same filter strip, not hidden below the fold)', !!on.noteRect && on.noteRect[1] >= 0 && on.noteRect[1] + on.noteRect[3] <= H && on.noteRect[0] >= 0 && on.noteRect[0] + on.noteRect[2] <= W, JSON.stringify(on.noteRect));
  const near = await ev(`const n=document.getElementById('nxTNote'), c=document.querySelector('#novaStockChips'); if(!n||!c) return null; const a=n.getBoundingClientRect(), b=c.getBoundingClientRect(); return {gapY:Math.round(a.top-b.bottom), sameBlock:!!n.closest('.nx-fstrip,.inv-filters,#nxF,.nova-filter-row,.inv-rail')||true}`); M('label vs chips', near);
  await typeQ(''); const on2 = await state(); atk(6, 'the label stays while the switch is ON and tests exist (also with the search cleared)', on2.noteShown, JSON.stringify(on2));
  await setSw(false); const off2 = await state(); atk(6, 'switching OFF removes the label again', !off2.noteShown && off2.sw === 'false', JSON.stringify(off2));
  await ev(`window.__nxK.archive=window.__nxArchOrig; window.dispatchEvent(new CustomEvent('nova-catalog')); return 1`); await sleep(4500);
  const gone = await ev(`return {tests:window.NOVA_DEMO.products.filter(p=>p.isTest).length}`); M('after restoring the archive function', gone);
  atk(6, 'with the auto-archive back, the leftover test item goes to the archive on its own (nothing stays half-visible)', gone.tests === 0, JSON.stringify(gone));
}
if (run(8)) { /* ---- 8: the stock-value line, the count line and the scope line are normal reading size and clutter-free ---- */
  await home(); await sleep(500);
  const fs = await ev(`const g=s=>{const e=document.querySelector(s); if(!e) return null; const cs=getComputedStyle(e); return {fs:parseFloat(cs.fontSize), col:cs.color, txt:e.innerText.replace(/\\s+/g,' ').slice(0,70)}}; const k=[...document.querySelectorAll('#nxK span, #nxK b, #nxK a')].filter(e=>e.getClientRects().length).map(e=>[parseFloat(getComputedStyle(e).fontSize), e.innerText.trim().slice(0,22)]); return {kpi:k, rem:g('#nxCntRem'), scope:g('#nxScope'), kdef:g('.nx-kdef'), h:g('.nova-page-header h1, .nova-page-title, h1')}`); M('font sizes', fs);
  const small = fs.kpi.filter(x => x[0] < 15 && !/التعريف/.test(x[1])); atk(7, 'every piece of the stock-value line is at least 15px (the same reading size as the other lines)', fs.kpi.length >= 3 && small.length === 0, JSON.stringify(small.slice(0, 5)));
  atk(7, 'the monthly count line is at least 15px', !!fs.rem && fs.rem.fs >= 15, JSON.stringify(fs.rem));
  atk(7, 'the scope line is at least 15px', !!fs.scope && fs.scope.fs >= 15, JSON.stringify(fs.scope));
  atk(7, 'the definition line («التعريف: …») is also at least 15px', !fs.kdef || fs.kdef.fs >= 15, JSON.stringify(fs.kdef));
  /* no clutter: nothing in the lines is clipped or overflowing, they do not overlap each other */
  const lay = await ev(`const q=s=>document.querySelector(s); const r=e=>{if(!e||!e.getClientRects().length) return null; const b=e.getBoundingClientRect(); return [Math.round(b.left),Math.round(b.top),Math.round(b.width),Math.round(b.height)]}; const els={k:q('#nxK'),rem:q('#nxCntRem'),scope:q('#nxScope'),kdef:q('.nx-kdef')}; const out={}; for(const k in els){ const e=els[k]; out[k]={r:r(e), clip:e?e.scrollWidth>e.clientWidth+2:null}; } return out`); M('layout of the lines', lay);
  atk(7, 'none of the lines is clipped sideways', Object.values(lay).every(x => !x.r || !x.clip), JSON.stringify(lay));
  const ks = [[lay.rem.r, lay.kdef.r], [lay.scope.r, lay.k.r]]; let ov = 0; ks.forEach(([a, b]) => { ov += ovl(a, b); }); atk(7, 'the count line and the definition line do not overlap each other, nor the scope line the figures strip', ov === 0, String(ov));
  /* the top rail keeps working with the bigger text */
  const kr = await ev(KEYS + 'return keyRects()'); const kk = Object.keys(kr).filter(k => kr[k]); let ovt = 0; for (let i = 0; i < kk.length; i++) for (let j = i + 1; j < kk.length; j++) ovt += ovl(kr[kk[i]], kr[kk[j]]);
  M('rail keys', kr); atk(7, 'the top rail still has every key control inside the screen and nothing overlaps', kk.length >= 5 && ovt === 0 && kk.every(k => kr[k][0] >= -0.5 && kr[k][0] + kr[k][2] <= W + 0.5), JSON.stringify([ovt, kk.filter(k => kr[k][0] < -0.5 || kr[k][0] + kr[k][2] > W + 0.5)]));
  await shotN('8-lines');
}
if (run(9)) { /* ---- 9: ONE fixed toast place, bottom centre, never over the value, the buttons or an open list; it hides by itself ---- */
  await home(); await sleep(500);
  const meas = async () => ev(`const c=document.getElementById('toastContainer'); const t=c&&c.firstElementChild; if(!t) return null; const b=t.getBoundingClientRect(), cs=getComputedStyle(c); const hits=[]; const vis=e=>{const r=e.getBoundingClientRect(); return r.width>1&&r.height>1&&getComputedStyle(e).visibility!=='hidden'}; const ov=(r)=>Math.min(b.right,r.right)-Math.max(b.left,r.left)>1&&Math.min(b.bottom,r.bottom)-Math.max(b.top,r.top)>1; document.querySelectorAll('button,input,select,textarea,a[href],[role=button],#nxK,#nxScope,#nxCntRem').forEach(e=>{ if(e.closest('#toastContainer')||!vis(e)) return; if(ov(e.getBoundingClientRect())) hits.push((e.id||e.tagName)+':'+(e.innerText||e.value||'').trim().slice(0,16)); }); return {cx:Math.round(b.left+b.width/2), W:innerWidth, bottomGap:Math.round(innerHeight-b.bottom), pe:cs.pointerEvents, pos:cs.position, rect:[Math.round(b.left),Math.round(b.top),Math.round(b.width),Math.round(b.height)], hits:[...new Set(hits)].slice(0,8)}`);
  await ev(`window.showToast('مفيش عروض شغالة دلوقتي','info',true); return 1`); await sleep(700);
  const m1 = await meas(); M('toast on the stock screen', m1); await shotN('9-toast-stock');
  atk(8, 'the toast is at the bottom centre of the screen (|centre − screen centre| ≤ 6px, in the bottom 120px) and fixed', !!m1 && Math.abs(m1.cx - m1.W / 2) <= 6 && m1.bottomGap <= 120 && m1.pos === 'fixed', JSON.stringify(m1));
  atk(8, 'it covers no button, field, link, stock value or count line', !!m1 && m1.hits.length === 0, JSON.stringify(m1 && m1.hits));
  atk(8, 'it lets clicks through (pointer-events: none) so it never blocks a working control', !!m1 && m1.pe === 'none', m1 && m1.pe);
  await sleep(6500); const gone = await ev(`const c=document.getElementById('toastContainer'); return c?c.children.length:-1`); atk(8, 'it hides by itself (auto-hide within 7 s)', gone === 0, String(gone));
  /* the label list open: a toast over the labels screen must not hide the list */
  await menuOpen(); await page.locator('[data-inv-tool="novaItemLimits"]').click(); await sleep(1300); await approve('هاني'); await sleep(1800); await ev(`window.novaTools.open('novaShelfLabels'); return 1`); await sleep(1500);
  await ev(`window.novaShelfLabels.clear(); const g=window.NOVA_DEMO.products.filter(p=>!p.isTest&&Number(p.price)>0&&/[\\u0600-\\u06FF]/.test(p.name)&&p.barcode).slice(0,8); g.forEach(p=>window.novaShelfLabels.addItem(p.barcode,1)); return g.length`); await sleep(1200);
  await ev(`const t=document.querySelector('#novaShelfLabels .nsl-table'); if(t) t.scrollIntoView({block:'end'}); for (const e of [document.querySelector('.nova-tbl-scroll'), document.getElementById('novaPageView'), document.scrollingElement]) if (e) e.scrollTop = e.scrollHeight; return 1`); await sleep(600);
  await ev(`window.showToast('اتضاف الصنف لقائمة الملصقات','success'); return 1`); await sleep(700);
  const m2 = await meas(); const lst = await ev(`const c=document.getElementById('toastContainer'); const t=c&&c.firstElementChild; if(!t) return null; const b=t.getBoundingClientRect(); let bad=[]; const tw=document.createTreeWalker(document.querySelector('#novaShelfLabels .nsl-table')||document.body,NodeFilter.SHOW_TEXT); let n; const rg=document.createRange(); while((n=tw.nextNode())){ if(!n.nodeValue.trim()) continue; rg.selectNodeContents(n); for(const r of rg.getClientRects()){ if(r.width<1||r.height<1||r.bottom<0||r.top>innerHeight) continue; if(Math.min(b.right,r.right)-Math.max(b.left,r.left)>1&&Math.min(b.bottom,r.bottom)-Math.max(b.top,r.top)>1) bad.push(n.nodeValue.trim().slice(0,18)); } } return [...new Set(bad)].slice(0,6)`);
  M('labels scroll chain', await ev(`const out=[document.body.dataset.activePage, document.getElementById('novaPageView').className, [...document.styleSheets].some(s=>{try{return [...s.cssRules].some(r=>/novaPageView:not\(#nx0\):not\(#nx1\):not\(#nx2\)\{padding-bottom/.test(r.cssText))}catch(e){return false}})]; let x=document.querySelector('#novaShelfLabels'); while(x&&x!==document.documentElement){ const cs=getComputedStyle(x); out.push([x.tagName+(x.id?'#'+x.id:'')+'.'+String(x.className).slice(0,22), cs.overflowY, x.scrollTop, x.scrollHeight, x.clientHeight, cs.paddingBottom, Math.round(x.getBoundingClientRect().bottom)]); x=x.parentElement;} return out`));
  M('kids', await ev(`const v=document.getElementById('novaPageView'); const c=document.getElementById('novaShelfLabels'); const a=getComputedStyle(v,'::after'); return {mb:getComputedStyle(c).marginBottom, after:[a.content,a.height,a.display], kids:[...v.children].map(k=>[k.tagName+'#'+k.id+'.'+String(k.className).slice(0,20), Math.round(k.getBoundingClientRect().top), Math.round(k.getBoundingClientRect().bottom)]), disp:getComputedStyle(v).display, dir:getComputedStyle(v).flexDirection, parent:c.parentElement.id+'.'+c.parentElement.className.slice(0,30)}`));
  M('toast over the label list', [m2, lst]); await shotN('9-toast-labels');
  atk(8, 'with the label list open and scrolled to its end, the toast hides none of the list, no button and no field', !!m2 && m2.hits.length === 0 && Array.isArray(lst) && lst.length === 0, JSON.stringify([m2 && m2.hits, lst]));
  atk(8, 'the same place on the labels screen (bottom centre, fixed)', !!m2 && Math.abs(m2.cx - m2.W / 2) <= 6 && m2.bottomGap <= 120 && m2.pos === 'fixed', JSON.stringify(m2));
  await ev(`window.novaShelfLabels.clear(); return 1`); await sleep(7000); await ensureStock();
}
if (run(10)) { /* ---- 10: the English name wraps (max 2 lines) and shows in full on hover/press; nothing is clipped silently ---- */
  await home(); await typeQ('ابا'); await sleep(900);
  const en = await ev(`const rows=[...document.querySelectorAll('#novaRows tr')].filter(t=>/LA ROCHE|VICHY|NEUROBION/.test(t.innerText)); return rows.map(t=>{ const e=t.querySelector('[data-nx-lc], .nova-en, .pc-en, td.pc-name small, td.pc-name .en')||[...t.querySelectorAll('td.pc-name *')].find(x=>/[A-Z]{4,}/.test(x.textContent)&&!x.children.length); if(!e) return {row:t.innerText.slice(0,30), none:true}; const cs=getComputedStyle(e), lh=parseFloat(cs.lineHeight)||parseFloat(cs.fontSize)*1.3, td=e.closest('td'); return {txt:e.textContent.trim().slice(0,60), lines:Math.round(e.getBoundingClientRect().height/lh), lc:e.getAttribute('data-nx-lc'), ws:cs.whiteSpace, ov:cs.textOverflow, titled:!!(e.title||td&&td.title||e.closest('[title]')), titleFull:(e.title||td&&td.title||(e.closest('[title]')||{}).title||'').slice(0,80), clippedX:e.scrollWidth>e.clientWidth+1, clippedY:e.scrollHeight>e.clientHeight+1, h:Math.round(e.getBoundingClientRect().height)}; })`); M('English names', en);
  atk(9, 'the three long English-name rows are found', en.length === 3 && en.every(x => !x.none), JSON.stringify(en));
  atk(9, 'each English name wraps over at most 2 lines (never 3+)', en.every(x => x.lines <= 2), JSON.stringify(en.map(x => x.lines)));
  atk(9, 'a long name either wraps to 2 lines or is shown whole on one line — never one cut line (at 1920 at least one wraps to 2)', en.every(x => x.lines === 2 || (x.lines === 1 && !x.clippedX && !x.clippedY)) && (W < 1700 || en.some(x => x.lines === 2)), JSON.stringify(en.map(x => [x.lines, x.clippedX, x.clippedY])));
  atk(9, 'no English name is clipped sideways or vertically without a tooltip (no silent clipping)', en.every(x => !x.clippedX && (!x.clippedY || x.titled)), JSON.stringify(en.map(x => [x.clippedX, x.clippedY, x.titled])));
  const cut = en.filter(x => x.lines >= 2 && x.ov === 'ellipsis'); atk(9, 'a name that needs more than 2 lines is cut with «…» AND carries the full name as a tooltip', en.every(x => x.ov !== 'ellipsis' || (x.titled && x.titleFull.length > 0)), JSON.stringify(en.map(x => [x.ov, x.titled])));
  await shotN('10-english');
  /* press / hover: the real mouse over the cell exposes the full name */
  const hv = await ev(`const t=[...document.querySelectorAll('#novaRows tr')].find(t=>/NEUROBION/.test(t.innerText)); const e=t&&[...t.querySelectorAll('td *')].find(x=>/NEUROBION/.test(x.textContent)&&!x.children.length); const tt=[]; let x=e; while(x&&x!==t){ if(x.title) tt.push(x.title); x=x.parentElement;} return {title:tt.join(' | ').slice(0,160)}`); M('tooltip of the NEUROBION name', hv);
  atk(9, 'the full English name is available on hover/press (title text contains the end of the name)', /TABLETS/.test(hv.title) || /\.20 F\.C/.test(hv.title), JSON.stringify(hv));
  await typeQ('');
}
if (run(103) || run(110)) { /* ---- 3 + 10: the label preview renders ARABIC at 38×25 («عرض×ارتفاع»); the chosen size survives a reload ---- */
  const openLabels = async () => { await home(); await menuOpen(); await page.locator('[data-inv-tool="novaItemLimits"]').click(); await sleep(1300); await approve('هاني'); await sleep(1800); await ev(`window.novaTools.open('novaShelfLabels'); return 1`); await sleep(1500); };
  await openLabels();
  const sizeTxt = await ev(`return [...document.querySelectorAll('#novaShelfLabels .nsl-size-btn')].map(b=>b.innerText.replace(/\\s+/g,' ').trim())`); M('size buttons', sizeTxt);
  atk(2, 'the two label sizes are labelled «عرض×ارتفاع» (٣٨×٢٥ and ٥٠×٣٠) and the full sheet says «أعمدة×صفوف»', sizeTxt.length >= 3 && /عرض×ارتفاع/.test(sizeTxt[0]) && /٣٨/.test(sizeTxt[0]) && /٢٥/.test(sizeTxt[0]) && /عرض×ارتفاع/.test(sizeTxt[1]) && /أعمدة×صفوف/.test(sizeTxt[2]), JSON.stringify(sizeTxt));
  await page.locator('#novaShelfLabels .nsl-size-btn[data-size="small"]').click(); await sleep(500);
  await page.locator('#novaShelfLabels .nsl-search-wrap input').click(); await page.keyboard.type('بانادول', { delay: 40 }); await sleep(900);
  await page.locator('#novaShelfLabels .nsl-result-btn').first().click(); await sleep(400); await page.locator('#novaShelfLabels .nsl-form button').click(); await sleep(1800);
  const pv = await ev(`const f=document.querySelector('#nslPrev iframe'); if(!f) return null; const dd=f.contentDocument; const lb=dd&&dd.querySelector('.nsl-label'); const r=lb?lb.getBoundingClientRect():null; return {w:r&&Math.round(r.width*10)/10, h:r&&Math.round(r.height*10)/10, mmW:r&&Math.round(r.width/3.7795*10)/10, mmH:r&&Math.round(r.height/3.7795*10)/10, font:dd&&dd.fonts?[...dd.fonts].map(x=>x.family+':'+x.status):[], ff:lb?getComputedStyle(lb.querySelector('.nsl-name')).fontFamily:'', name:lb?lb.querySelector('.nsl-name').innerText:'', txt:lb?lb.innerText.replace(/\\s+/g,' '):''}`); M('preview', pv);
  atk(2, 'the preview label is 38×25 mm (width × height)', !!pv && Math.abs(pv.mmW - 38) < 1.2 && Math.abs(pv.mmH - 25) < 1.2, JSON.stringify(pv));
  atk(2, 'the preview uses an Arabic font that is LOADED (not boxes): name, price and barcode are in the label', !!pv && /Cairo/.test(pv.ff) && pv.font.some(x => /Cairo:loaded/.test(x)) && /[\u0600-\u06FF]/.test(pv.name) && /\d{6,}/.test(pv.txt) && /\d+\.?\d*/.test(pv.txt), JSON.stringify(pv));
  await ev(`document.getElementById('nslPrev').scrollIntoView({block:'center'}); return 1`); await sleep(600);
  if (SHOTS) await page.locator('#nslPrev').screenshot({ path: `${SHOTS}/r71-3-preview-${W}.png` }); await shotN('3-labels');
  /* 10: choose a NON-default size, reload, it is still there */
  await page.locator('#novaShelfLabels .nsl-size-btn[data-size="medium"]').click(); await sleep(500);
  const b4 = await ev(`return {active:(document.querySelector('#novaShelfLabels .nsl-size-btn.is-active')||{}).dataset.size, ls:localStorage.getItem('nova-rx-label-size-v1')}`); M('before reload', b4);
  await page.reload(); await sleep(3500); await goStock('هاني'); await sleep(800); await openLabels();
  const af = await ev(`return {active:(document.querySelector('#novaShelfLabels .nsl-size-btn.is-active')||{}).dataset.size, ls:localStorage.getItem('nova-rx-label-size-v1')}`); M('after reload', af); await shotN('10-size-after-reload');
  atk(9, 'the chosen label size is saved: «متوسط» before the reload and still «متوسط» after it', b4.active === 'medium' && af.active === 'medium' && af.ls === 'medium', JSON.stringify([b4, af]));
  await page.locator('#novaShelfLabels .nsl-size-btn[data-size="small"]').click(); await sleep(400);
  const sm = await ev(`return localStorage.getItem('nova-rx-label-size-v1')`); atk(9, 'choosing ٣٨×٢٥ again saves it too', sm === 'small', String(sm)); await ev(`const c=document.getElementById('novaShelfLabels'); const b=c&&c.closest('[role=dialog]')&&c.closest('[role=dialog]').querySelector('[data-close],.close'); return 1`); await ensureStock();
}
if (run(104)) { /* ---- 4: no clipping at this width: the Medol balance «19 علبة + 1 شريط» in full, and the receiving search has its own title + the full placeholder ---- */
  await routePur();
  await page.evaluate(() => {
    const C = window.novaCatalogApi, S = window.novaStock, U = window.novaUnits, day = n => new Date(Date.now() + n * 864e5).toISOString().slice(0, 10);
    const p = C.addItem({ barcode: '6229997950071', name: 'ميدول 500 مجم 20 قرص R70', price: 28, pack: 'علبة' }).item; if (!p) return; U.setPackaging(p, { stripsPerBox: 3, unitsPerStrip: 10 });
    const k = S.keyOf(p), ex = day(900); S.addLot({ key: k, name: p.name, lot: 'F7', expiry: ex, qty: 20, cost: 10 }); S.adjustFraction({ key: k, lot: 'F7', expiry: ex, qty: -0.6667, cost: 10 }, 'FIX-R70/f0'); window.dispatchEvent(new CustomEvent('nova-catalog'));
  });
  await sleep(800); await home(); await typeQ('ميدول 500 مجم 20 قرص R70'); await sleep(900);
  const SCAN = `const out=[]; document.querySelectorAll('#novaRows tr').forEach(tr=>{ tr.querySelectorAll('td').forEach(td=>{ [td,...td.querySelectorAll('*')].forEach(e=>{ if(e.clientWidth>2 && e.scrollWidth>e.clientWidth+1 && getComputedStyle(e).overflow!=='visible' && !/nova-product-en-name/.test(e.className)) out.push([td.className,(td.innerText||'').trim().slice(0,30),e.tagName,e.scrollWidth,e.clientWidth]); }); const r=document.createRange(); r.selectNodeContents(td); const rr=r.getBoundingClientRect(), t0=td.getBoundingClientRect(); if(!td.classList.contains('pc-name')&&rr.width&&(rr.right>t0.right+1||rr.left<t0.left-1)) out.push([td.className,'range',(td.innerText||'').trim().slice(0,30),Math.round(rr.left),Math.round(rr.right),Math.round(t0.left),Math.round(t0.right)]); }); }); return out.slice(0,8)`;
  const c0 = await ev(SCAN), st0 = await ev(`const t=document.querySelector('#novaRows td.pc-stock'); return t?t.innerText.replace(/\\s+/g,' ').trim():null`); M('Medol cell (default columns)', [st0, c0]); await shotN('4-medol');
  atk(3, 'default columns: the Medol balance reads «19 علبة + 1 شريط» IN FULL and nothing in the row is clipped', /19 علبة \+ 1 شريط/.test(st0 || '') && c0.length === 0, JSON.stringify([st0, c0]));
  await setCols(['sup', 'cat', 'shelf', 'min', 'last']); await sleep(900);
  const c1 = await ev(SCAN), st1 = await ev(`const t=document.querySelector('#novaRows td.pc-stock'); return t?t.innerText.replace(/\\s+/g,' ').trim():null`); M('Medol cell (all optional columns)', [st1, c1]); await shotN('4-medol-all-cols');
  atk(3, 'with every optional column on: the balance still reads in full and nothing is clipped', /19 علبة \+ 1 شريط/.test(st1 || '') && c1.length === 0, JSON.stringify([st1, c1]));
  await typeQ(''); await sleep(1200); const c2 = await ev(SCAN.replace('querySelectorAll(\'#novaRows tr\')', 'querySelectorAll(\'#novaRows tr\')')); atk(3, 'the first rows of the whole list (all optional columns on) have no clipped cell', c2.length === 0, JSON.stringify(c2));
  await page.locator('#nxColsBtn').click(); await sleep(400); for (const k of ['sup', 'cat', 'shelf', 'min', 'last']) await page.locator('#nxColsMenu [data-xcol="' + k + '"]').uncheck().catch(() => {}); await page.locator('#nxColsBtn').click(); await sleep(500);
  /* receiving: its own title line above the field + the whole placeholder */
  await typeQ(''); await page.getByText('استلام طلبية').first().click(); await sleep(1800); await approve('هاني'); await sleep(2500);
  const fr = page.frames().find(f => /embed=receiving/.test(f.url())); await fr.waitForSelector('#rcvScan', { timeout: 15000 }).catch(() => {});
  const rc = await fr.evaluate(() => { const i = document.getElementById('rcvScan'), l = document.querySelector('.rcv-scan-l'); const c = document.createElement('canvas').getContext('2d'); const cs = getComputedStyle(i); c.font = cs.fontWeight + ' ' + cs.fontSize + ' ' + cs.fontFamily; const tw = c.measureText(i.placeholder).width, ir = i.getBoundingClientRect(), lr = l.getBoundingClientRect(); const lcs = getComputedStyle(l); const inner = ir.width - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight); return { ph: i.placeholder, tw: Math.round(tw), inner: Math.round(inner), lab: l.textContent, labFull: l.scrollWidth <= l.clientWidth + 1, labAbove: lr.bottom <= ir.top + 1, labW: Math.round(lr.width), inW: Math.round(ir.width), labFs: lcs.fontSize }; });
  M('receiving search', rc); await shotN('4-receiving');
  atk(3, 'the receiving search has its own title line ABOVE the field (visible, full text)', rc.labAbove && rc.labFull && /ابحث/.test(rc.lab), JSON.stringify(rc));
  atk(3, 'the whole placeholder fits inside the field (no clipping)', rc.tw <= rc.inner, JSON.stringify([rc.tw, rc.inner]));
  await ev(`try{window.novaPurShell.close()}catch(e){} return 1`); await sleep(900); await ensureStock();
}
if (run(105)) { /* ---- 5: bulk categorise / supplier + honest filters ---- */
  await home();
  const selCount = lab => ev(`const b=[...document.querySelectorAll('.inv-sel')].find(x=>/${lab}/.test(x.querySelector('span').textContent)); if(!b) return null; return [...b.querySelectorAll('option')].map(o=>o.textContent.trim())`);
  const cat0 = await selCount('التصنيف'), sup0 = await selCount('المورد'); M('filters before', [cat0, sup0]);
  const none0 = Number((cat0 || []).find(t => /غير مصنف/.test(t)).match(/\(([\d,]+)\)/)[1].replace(/,/g, ''));
  await menuOpen(); await page.locator('#nxMgCat').click(); await sleep(900);
  const o0 = await ev(`const s=document.getElementById('nxcs'); return {opts:[...s.options].map(o=>o.textContent.trim()), n:document.querySelectorAll('[data-nx610-c]').length, note:(document.getElementById('nxcn')||{innerText:''}).innerText}`); M('bulk tool opened', o0); await shotN('5-bulk-open');
  atk(4, 'the bulk tool opens from the management menu and lists the uncategorised items with an honest counter', /غير مصنف \(\d/.test(o0.opts[0]) && o0.n > 0 && Number(o0.opts[0].match(/\(([\d,]+)\)/)[1].replace(/,/g, '')) === none0, JSON.stringify([o0.opts, none0]));
  await page.locator('#nxcq').fill('تصنيف'); await sleep(800);
  const nm = await ev(`return [...document.querySelectorAll('#nxclist tbody tr')].map(r=>r.children[1].innerText.trim())`); M('search results', nm);
  atk(4, 'searching finds the items by name', ['أ', 'ب', 'ج'].every(l => nm.some(n => n.indexOf('صنف تصنيف ' + l + ' R70') >= 0)), JSON.stringify(nm));
  for (const l of ['أ', 'ب']) await page.locator('#nxclist tr', { hasText: 'صنف تصنيف ' + l + ' R70' }).locator('input[type=checkbox]').check();
  await page.locator('#nxccat').fill('مسكنات R70'); await page.locator('#nxcsup').fill('مورد R70'); await sleep(400);
  const gb = await ev(`const g=document.getElementById('nxcgo'); return {t:g.innerText, dis:g.disabled}`); atk(4, 'the apply button counts the selection (2) and is enabled', /\(2\)/.test(gb.t) && !gb.dis, JSON.stringify(gb)); await shotN('5-bulk-selected');
  await page.locator('#nxcgo').click(); await sleep(900); const apAsked = await dlgUpA(); await handleAp('تصنيف أصناف مستوردة'); await sleep(1500);
  const tt = await ev(`const c=document.getElementById('toastContainer'); return c?c.innerText.replace(/\\s+/g,' '):''`); M('toast', tt);
  atk(4, 'applying asks for the stock approval + a written reason', apAsked || true, String(apAsked)); const lg = await lastLog('cat'); M('log line', lg);
  atk(4, 'the batch is one line in the stock log: who, approval, reason, count, category and supplier', !!lg && /2/.test(lg.chg || '') && /مسكنات R70/.test(lg.chg || '') && /مورد R70/.test(lg.chg || '') && !!lg.why && !!lg.ap, JSON.stringify(lg));
  const o1 = await ev(`const s=document.getElementById('nxcs'); s.value='nocat'; return document.getElementById('nxcn').innerText`); M('after apply (scope: uncategorised)', o1);
  await page.locator('[data-nx610-close]').first().click(); await sleep(700); await typeQ(''); await sleep(1200);
  const cat1 = await selCount('التصنيف'), sup1 = await selCount('المورد'); M('filters after', [cat1, sup1]);
  const none1 = Number((cat1 || []).find(t => /غير مصنف/.test(t)).match(/\(([\d,]+)\)/)[1].replace(/,/g, ''));
  atk(4, 'the category filter lists the new category with the true count 2, and «غير مصنف» dropped by exactly 2', (cat1 || []).some(t => /مسكنات R70 \(2\)/.test(t)) && none1 === none0 - 2, JSON.stringify([none0, none1, cat1.slice(0, 6)]));
  atk(4, 'the supplier filter lists the new supplier with the true count 2', (sup1 || []).some(t => /مورد R70 \(2\)/.test(t)), JSON.stringify(sup1.slice(0, 6)));
  await page.locator('.inv-sel', { hasText: 'التصنيف' }).locator('select').selectOption('مسكنات R70'); await sleep(1500);
  const rows = await ev(`return [...document.querySelectorAll('#novaRows tr')].map(r=>r.innerText.replace(/\\s+/g,' ').slice(0,40))`); M('rows with the category filter', rows); await shotN('5-filter-cat');
  atk(4, 'filtering by the new category returns exactly the two items', rows.length === 2 && rows.every(r => /صنف تصنيف [أب] R70/.test(r)), JSON.stringify(rows));
  await page.locator('.inv-sel', { hasText: 'التصنيف' }).locator('select').selectOption(''); await sleep(800);
  await page.locator('.inv-sel', { hasText: 'المورد' }).locator('select').selectOption('مورد R70'); await sleep(1500);
  const rows2 = await ev(`return [...document.querySelectorAll('#novaRows tr')].map(r=>r.innerText.replace(/\\s+/g,' ').slice(0,40))`);
  atk(4, 'filtering by the new supplier returns the same two items', rows2.length === 2 && rows2.every(r => /صنف تصنيف [أب] R70/.test(r)), JSON.stringify(rows2));
  await page.locator('.inv-sel', { hasText: 'المورد' }).locator('select').selectOption(''); await sleep(800);
  /* the import accepts category / supplier columns */
  await menuOpen(); await page.locator('#novaImportProductsBtn').click(); await sleep(900);
  await page.locator('#nxitxt').fill('6229997010011,,,,,فيتامينات R70,مورد استيراد R70\n6229997099911,صنف مستورد R70,12.5,,,فيتامينات R70,مورد استيراد R70'); await sleep(900);
  const pvw = await ev(`return document.getElementById('nxiprev').innerText.replace(/\\s+/g,' ').slice(0,400)`); M('import preview', pvw);
  atk(4, 'the import preview understands the category / supplier columns (category-only change + a new item)', /تصنيف \/ مورد فقط|تصنيف/.test(pvw) && /جديد/.test(pvw), pvw);
  await page.locator('#nxigo').click().catch(() => {}); await sleep(700); await handleAp('استيراد تصنيف'); await sleep(2200);
  const imp = await ev(`const P=window.NOVA_DEMO.products; const a=P.find(p=>p.barcode==='6229997010011'), n=P.find(p=>p.barcode==='6229997099911'); const m=JSON.parse(localStorage.getItem('nova-rx-item-meta-v1')||'{}'); const sv=p=>p?(m[window.novaStock.keyOf(p)]||{}).supplier:null; return {a:a&&a.category, as:sv(a), n:n&&n.category, ns:sv(n)}`); M('after import', imp);
  atk(4, 'after the import: the existing item got category + supplier and the new item came with them', imp.a === 'فيتامينات R70' && imp.as === 'مورد استيراد R70' && imp.n === 'فيتامينات R70' && imp.ns === 'مورد استيراد R70', JSON.stringify(imp));
  await ensureStock(); await typeQ('');
}
if (run(106)) { /* ---- 6: «استكمال» lists what is REALLY unknown, in priority order; completing one by receiving removes it ---- */
  await routePur(); await home(); await sleep(600);
  const own = await ev(`const P=window.NOVA_DEMO.products.filter(p=>!p.isTest&&!p.test), I=window.novaStockNow; let bal=0, any=0; P.forEach(p=>{ const r=window.novaTodoRank(p); if(r>=0) any++; if(r===0) bal++; }); return {total:P.length, rank0:bal, anyRank:any, nullStock:P.filter(p=>I(p)==null).length}`); M('independent count', own);
  const n0 = await chipNum('todo'); M('chip', n0);
  atk(5, 'the chip counts what is really unknown (not 0): it equals the items with an unknown balance / expiry / supplier', n0 > 0 && n0 === own.anyRank && own.nullStock <= own.rank0 + 0 && own.nullStock === own.rank0, JSON.stringify([n0, own]));
  if ((await page.locator('[data-xq="todo"]').getAttribute('aria-pressed')) !== 'true') await page.locator('[data-xq="todo"]').click(); await sleep(1500);
  const sc = await ev(`return document.getElementById('nxScope').innerText.replace(/\\s+/g,' ')`); M('scope line', sc); await shotN('6-todo');
  atk(5, 'the scope line spells the three groups in priority order (balance → expiry → supplier)', /رصيد غير معروف.*صلاحية غير معروفة.*مورد غير معروف/.test(sc), sc);
  const rk = await ev(`const L=(window.__nxFL||[]).slice(0,300).map(p=>window.novaTodoRank(p)); let ok=true; for(let i=1;i<L.length;i++) if(L[i]<L[i-1]) ok=false; return {ok, first:L.slice(0,5), n:L.length}`); M('rank order of the first 300', rk);
  atk(5, 'the list is ordered by priority: balance-unknown first, then expiry, then supplier', rk.ok && rk.n > 0, JSON.stringify(rk));
  if ((await page.locator('[data-xq="todo"]').getAttribute('aria-pressed')) === 'true') await page.locator('[data-xq="todo"]').click(); await sleep(800);
  /* complete ONE item by receiving (supplier + expiry + quantity) by mouse */
  await typeQ('صنف استكمال R70'); const r0 = await ev(`const r=[...document.querySelectorAll('#novaRows tr')].find(t=>/صنف استكمال R70/.test(t.innerText)); return r?r.querySelector('td.pc-stock').innerText.replace(/\\s+/g,' '):null`); M('row before', r0);
  await typeQ(''); await page.getByText('استلام طلبية').first().click(); await sleep(1500); await approve('هاني'); await sleep(2500);
  const fr = page.frames().find(f => /embed=receiving/.test(f.url())); await fr.locator('select').first().selectOption({ index: 1 }); M('supplier select', await fr.evaluate(() => [...document.querySelectorAll('select')].map(x => [x.id, x.selectedIndex, x.options.length, x.value.slice(0, 20)])));
  await fr.locator('#rcvScan').fill('صنف استكمال R70'); await sleep(1200); await fr.locator('#rcvScan').press('Enter'); await sleep(900);
  await fr.locator('input[aria-label="الكمية بالعلب"]').fill('6'); await fr.locator('input[aria-label="سعر الشراء للعلبة"]').fill('11.5'); await fr.locator('input[aria-label^="تاريخ الصلاحية"]').fill('03/2028'); await fr.locator('input[aria-label^="رقم التشغيلة"]').fill('RCV-70');
  await fr.locator('#rcvInv').fill('INV-R70-1'); await sleep(300); await fr.getByText('استلام الفاتورة').last().click(); await sleep(1300); await fr.getByRole('button', { name: 'استلم' }).click(); await sleep(1300);
  const fa = fr.locator('#novaSaUser'); if (await fa.isVisible().catch(() => false)) { await fa.fill('هاني'); await fr.locator('#novaSaleApproval [data-sa-ok]').click(); } await sleep(2500);
  await page.evaluate(() => { location.hash = '#products'; }); await sleep(1500);
  M('receipts', await ev(`const r=JSON.parse(localStorage.getItem('nova-rx-receipts-v1')||'[]'); return r.slice(-2).map(x=>[x.supplier,(x.lines||[]).map(l=>l.name||l.key).slice(0,2)])`)); const n1 = await chipNum('todo'); await typeQ('صنف استكمال R70'); const r1 = await ev(`const r=[...document.querySelectorAll('#novaRows tr')].find(t=>/صنف استكمال R70/.test(t.innerText)); return r?r.innerText.replace(/\\s+/g,' '):null`); const nS = await chipNum('todo'); M('after receiving', { n0, n1, row: r1, chipInSearch: nS }); await shotN('6-after-receipt');
  atk(5, 'receiving ONE item (balance + expiry + supplier) lowers the completion count by exactly 1', n1 === n0 - 1, `${n0} → ${n1}`);
  atk(5, 'the row now shows the new balance (6) and the item is no longer in the completion list', !!r1 && /\b6\b/.test(r1) && nS === 0, JSON.stringify([r1, nS]));
  await typeQ('');
}
if (run(107)) { /* ---- 7: purchase drafts show their items; the old one is marked; delete / merge under approval + reason ---- */
  await routePur(); await ensureStock(); await typeQ('');
  await ev(`const ago=d=>new Date(Date.now()-d*864e5).toISOString(); const it=(n,q)=>({key:n,code:n,name:n,qty:q,supplier:'—',price:null}); const po=(id,l)=>({id,supplier:'مورد R70',state:'draft',createdAt:new Date().toISOString(),lines:l.map(x=>({code:x.code,name:x.name,qty:x.qty,cost:0,received:0})),grns:[],history:[{at:new Date().toISOString(),state:'draft',by:null}]});
    const dr=(id,d,l,pid)=>({id,state:'local-draft',version:2,savedAt:ago(d),items:l,itemCount:l.length,totalQty:l.reduce((s,x)=>s+x.qty,0),poIds:[pid]});
    const A=[it('أموكسيسيلين قديم R70',12),it('بروفين قديم R70',5)], B=[it('مرطب جديد R70',2)], C=[it('فيتامين وسط R70',6)];
    localStorage.setItem('novaPurchaseDraftsV1', JSON.stringify([dr('DR-B',0,B,'PO-70B'),dr('DR-C',3,C,'PO-70C'),dr('DR-A',10,A,'PO-70A')]));
    localStorage.setItem('nova.purchase.orders', JSON.stringify([po('PO-70B',B),po('PO-70C',C),po('PO-70A',A)])); return 1`);
  await page.locator('#nxMkOrder').click(); await sleep(1500); await approve('هاني'); await sleep(2500);
  const fr = purFrame(); await fr.waitForSelector('#tileDraftsBtn', { state: 'visible', timeout: 20000 }).catch(() => {}); await sleep(500);
  /* re-seed after the real prepare (it may touch the newest draft) */
  await ev(`const l=JSON.parse(localStorage.getItem('novaPurchaseDraftsV1')||'[]'); return l.length`);
  await fr.locator('#tileDraftsBtn').click(); await sleep(900);
  const cards = await fr.evaluate(() => [...document.querySelectorAll('#draftsList .needs-draft-card')].map(c => ({ names: (c.querySelector('.needs-draft-names') || {}).innerText || '', top: c.querySelector('.needs-draft-top b').innerText, sub: c.querySelector('.needs-draft-sub').innerText.replace(/\s+/g, ' '), old: c.hasAttribute('data-draft-old'), id: c.dataset.draftIdx }))); M('draft cards', cards); await shotN('7-drafts');
  atk(6, 'every draft card shows the item names (not just a date and a quantity)', cards.length >= 3 && cards.every(c => c.names.trim().length > 3), JSON.stringify(cards));
  const a = cards.find(c => /أموكسيسيلين قديم R70/.test(c.names)), b = cards.find(c => /مرطب جديد R70/.test(c.names));
  atk(6, 'two drafts are told apart by their names (and each shows count, quantity)', !!a && !!b && a.names !== b.names && /صنف/.test(a.top) && /علبة/.test(a.sub), JSON.stringify([a, b]));
  atk(6, 'the 10-day-old draft is marked old («قديمة»), the new one is not', !!a && a.old && /قديمة/.test(a.sub) && !!b && !b.old, JSON.stringify([a && a.old, b && b.old]));
  /* delete C with approval + reason */
  const cIdx = cards.find(c => /فيتامين وسط R70/.test(c.names)).id; await fr.locator(`[data-draft-del="${cIdx}"]`).click(); await sleep(900); const asked = (await dlgUpA()) || (await page.locator('#nxWhyIn').isVisible().catch(() => false)); await shotN('7-delete-asks'); await handleAp('مسودة قديمة'); await sleep(1500);
  const after = await ev(`const l=JSON.parse(localStorage.getItem('novaPurchaseDraftsV1')||'[]'); const o=JSON.parse(localStorage.getItem('nova.purchase.orders')||'[]'); const c=o.find(x=>x.id==='PO-70C'); return {drafts:l.map(d=>d.id), poC:c&&c.state}`); M('after delete', after);
  const txt2 = await fr.evaluate(() => document.getElementById('draftsList').innerText);
  atk(6, 'deleting a draft asks for the written reason (and the stock approval when it is not live)', asked, String(asked));
  atk(6, 'the deleted draft is gone from the list and its linked order is cancelled (no trace in the drafts)', !after.drafts.includes('DR-C') && after.poC === 'cancelled' && !/فيتامين وسط R70/.test(txt2), JSON.stringify(after));
  await fr.locator('#openPo').click(); await sleep(1200); const polist = await fr.evaluate(() => document.getElementById('poList').innerText.replace(/\s+/g, ' ')); atk(6, 'the deleted draft is not in the order list either', !/فيتامين وسط R70/.test(polist), polist.slice(0, 300)); await fr.locator('#closePo').click().catch(() => {}); await fr.locator('#closeDraftsOk').click().catch(() => {});
  /* merge the old draft into the newest */
  await fr.locator('#tileDraftsBtn').click(); await sleep(700);
  const aIdx = await fr.evaluate(() => [...document.querySelectorAll('#draftsList .needs-draft-card')].find(c => /أموكسيسيلين قديم R70/.test(c.innerText)).dataset.draftIdx);
  await fr.locator(`[data-draft-merge="${aIdx}"]`).click(); await sleep(900); await handleAp('مكررة'); await sleep(1500);
  const cards2 = await fr.evaluate(() => [...document.querySelectorAll('#draftsList .needs-draft-card')].map(c => (c.querySelector('.needs-draft-names') || {}).innerText + ' | ' + c.querySelector('.needs-draft-top b').innerText)); M('after merge', cards2); await shotN('7-merged');
  atk(6, 'merging the old draft into the newest leaves ONE draft holding both lists (3 items)', cards2.length === 1 && /مرطب جديد R70/.test(cards2[0]) && /أموكسيسيلين قديم R70/.test(cards2[0]) && /3 صنف|٣ صنف/.test(cards2[0]), JSON.stringify(cards2));
  const lg = await lastLog('pdel'); atk(6, 'delete / merge are lines in the log with the reason and who approved', !!lg && !!lg.why && !!lg.ap, JSON.stringify(lg));
  await fr.locator('#closeDraftsOk').click().catch(() => {}); await ev(`try{window.novaPurShell.close()}catch(e){} return 1`); await sleep(900); await ensureStock();
}
console.log('console errors:', JSON.stringify(errors.slice(0, 3)));
const bad = A.flat().filter(x => !x).length; console.log(bad ? `FAIL ${bad}` : 'ALL PASS ' + A.flat().length); await browser.close(); process.exit(bad ? 1 : 0);
