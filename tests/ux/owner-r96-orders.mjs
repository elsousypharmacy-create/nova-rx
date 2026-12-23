// OWNER-R96 (orders screen, owner member verdict 8.9/10 on fb95, target 9): real mouse at FB_W x FB_H (1366x768 and 1920x959). Items: (1) the Orders approval no longer opens stock / purchase price / margin — stock is its own 10-minute gate; (2) cancelling ANY door gate returns to the sale screen in one press; (3) the purchase-invoice details window is readable (contrast); (4) corrected old lines are struck through, and the reconcile dialog shows no figure before the approval (non-matching balances).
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
A.length=0; for(let q=0;q<20;q++) A.push([]);
await goStock('هاني'); await sleep(2500);
if (run(1)) {
  await routePur();
  const nv = await ev(`const b=document.getElementById('novaPurchasesNav'); const r=b.getBoundingClientRect(); return [r.left+r.width/2,r.top+r.height/2]`);
  await page.mouse.click(nv[0], nv[1]); await sleep(3500); await approve('هاني').catch(() => {}); await sleep(2500);
  let fr = purFrame();
  const frOff = () => ev(`const f=[...document.querySelectorAll('iframe')].find(x=>/purchases/.test(x.src)); const r=f.getBoundingClientRect(); return [r.left,r.top]`);
  const inF = async (js, arg) => fr.evaluate(js, arg);
  const frm = async sel => { const o = await frOff(); const r = await inF(s => { const e = document.querySelector(s); if (!e || !e.getClientRects().length) return null; e.scrollIntoView({ block: 'nearest' }); const q = e.getBoundingClientRect(); return [q.left, q.top, q.width, q.height]; }, sel); return r && [o[0] + r[0], o[1] + r[1], r[2], r[3]]; };
  const fclick = async sel => { const r = await frm(sel); if (!r) return false; await page.mouse.click(r[0] + r[2] / 2, r[1] + r[3] / 2); return true; };
  const rcvRect = async () => { const o = await frOff(); const fo = await inF(() => { const f = document.getElementById('receiveFrame'); const r = f.getBoundingClientRect(); return [r.left, r.top]; }); const rf = page.frames().find(f => /embed=receiving/.test(f.url())); const r = await rf.evaluate(() => { const e = document.getElementById('rcvOk'); const q = e.getBoundingClientRect(); return [q.left, q.top, q.width, q.height, e.textContent.trim(), !!document.getElementById('nxBuild')]; }); return { rect: [o[0] + fo[0] + r[0], o[1] + fo[1] + r[1], r[2], r[3]], text: r[4], stamp: r[5], rf }; };
  const tab = async t => { await fclick('[data-shell-tab="' + t + '"]'); await sleep(2500); };
  const near = (a, b, t) => a.every((v, i) => Math.abs(v - b[i]) <= t);

  const dg = s => Number(String(s).replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[^0-9.]/g, '')) || 0;
  const rowsN = () => inF(() => document.querySelectorAll('#rows tr[data-key]').length);
  const addBySearch = async q => { await fclick('#needsSearchInput'); await page.keyboard.type(q, { delay: 20 }); await sleep(700); await page.keyboard.press('Enter'); await sleep(900); };
  const clearSearch = async () => { await inF(() => { const i = document.getElementById('needsSearchInput'); i.value = ''; document.getElementById('needsSearchClear').hidden = true; document.getElementById('needsSearchDropdown').hidden = true; const p = document.getElementById('needsOptsPanel'); if (p) p.hidden = true; }); };
  const box = sel => inF(s => { const e = document.querySelector(s); if (!e || !e.getClientRects().length) return null; const r = e.getBoundingClientRect(); return [r.left, r.top, r.width, r.height].map(Math.round); }, sel);
  const W = (await inF(() => innerWidth)), H = (await inF(() => innerHeight));
  await inF(() => { window.NOVA_NEEDS_CATALOG = [
    { id: 't-zero', code: '900001', name: 'تيست صفر بسعر', stock: 0, price: 12 },
    { id: 't-nop', code: '900002', name: 'تيست بلا سعر', stock: 5 },
    { id: 't-ok', code: '900003', name: 'تيست عادي', stock: 5, price: 20 },
    { id: 't-both', code: '900004', name: 'تيست صفر وبلا سعر', stock: 0 },
    { id: 't-long', code: '900005', name: 'تيست اسم طويل جدا لصنف دوائي 500 مجم 30 قرص فوار بنكهة الليمون والنعناع للاطفال والكبار', stock: 5, price: 33 },
    { id: 't-al', code: '900011', name: 'تيست الفا', stock: 5, price: 31 },
    { id: 't-be', code: '900012', name: 'تيست بيتا', stock: 5, price: 32 },
    { id: 't-mid', code: '900006', name: 'تيست متوسط الطول 20 كبسول جيلاتين', stock: 5, price: 44 }
  ]; });
  const setRows = async n => {
    let g = 0; while ((await rowsN()) > n && g++ < 20) { await fclick('#rows tr[data-key]:last-child .needs-trash'); await sleep(450); }
    const names = ['بانادول', 'فيتموتوس', 'اوميبريس', 'كحول 70', 'جابا بلس']; let k = 0;
    while ((await rowsN()) < n && k < names.length) { await addBySearch(names[k++]); }
    await clearSearch(); await sleep(300);
  };
  const popState = () => inF(() => {
    const cells = [...document.querySelectorAll('#rows tr[data-key] td')].filter(td => td.getClientRects().length && td.getBoundingClientRect().width).map(td => td.getBoundingClientRect());
    const rows = [...document.querySelectorAll('#rows tr[data-key]')].map(t => t.getBoundingClientRect());
    const pops = [...document.querySelectorAll('#needsSearchDropdown, #needsOptsPanel')].filter(e => !e.hidden && e.getClientRects().length).map(e => ({ id: e.id, r: e.getBoundingClientRect() }));
    const en = document.getElementById('needsEnd'), er = en && !en.hidden ? en.getBoundingClientRect() : null;
    const hit = (a, b) => Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 1;
    const out = { pops: pops.map(p => [p.id, Math.round(p.r.left), Math.round(p.r.top), Math.round(p.r.width), Math.round(p.r.height)]), lastBottom: rows.length ? Math.round(rows[rows.length - 1].bottom) : null, endBottom: er ? Math.round(er.bottom) : null, covered: 0, coveredEnd: 0, inView: true };
    pops.forEach(p => { cells.forEach(c => { if (hit(p.r, c)) out.covered++; }); if (er && hit(p.r, er)) out.coveredEnd++; if (p.r.top > innerHeight - 150) out.inView = false; });
    out.rowsN = rows.length; return out;
  });
  const pressVal = async (sel) => { const b = await frm(sel); if (!b) return false; await page.mouse.click(b[0] + b[2] / 2, b[1] + b[3] / 2); await sleep(500); return true; };
  const qOf = n => inF(i => { const e = document.querySelectorAll('#rows tr[data-key] [data-qty-val]')[i]; return e ? e.textContent.trim() : null; }, n);
  const geo = () => inF(() => { const R = s => { const e = document.querySelector(s); if (!e || !e.getClientRects().length) return null; const r = e.getBoundingClientRect(); return [r.left, r.top, r.width, r.height].map(Math.round); }; return { prep: R('#prepareOrderBtn'), sum: R('#needsSum'), search: R('#needsSearchBox'), hd: R('#needsTableWrap thead'), short: R('#shortTotal'), why: R('#prepareWhy') }; });
  const same = (a, b, t) => Object.keys(a).every(k => (a[k] === null && b[k] === null) || (a[k] && b[k] && a[k].every((v, i) => Math.abs(v - b[k][i]) <= t)));

  const rcv = async () => { await tab('receive'); await sleep(600); };
  const cNum = v => Number(String(v).replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[^0-9.]/g, ''));
  /* contrast helper source (runs inside a frame) */
  const CONTRAST = `(el) => { const parse = c => { const m = c.match(/[\\d.]+/g).map(Number); return { r: m[0], g: m[1], b: m[2], a: m.length > 3 ? m[3] : 1 }; }; const lum = c => { const f = v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }; return 0.2126 * f(c.r) + 0.7152 * f(c.g) + 0.0722 * f(c.b); }; let bg = { r: 255, g: 255, b: 255 }; const stack = []; let e = el; while (e) { stack.push(parse(getComputedStyle(e).backgroundColor)); e = e.parentElement; } for (let i = stack.length - 1; i >= 0; i--) { const c = stack[i]; if (c.a > 0) bg = { r: c.r * c.a + bg.r * (1 - c.a), g: c.g * c.a + bg.g * (1 - c.a), b: c.b * c.a + bg.b * (1 - c.a) }; } const fg = parse(getComputedStyle(el).color); const f2 = { r: fg.r * fg.a + bg.r * (1 - fg.a), g: fg.g * fg.a + bg.g * (1 - fg.a), b: fg.b * fg.a + bg.b * (1 - fg.a) }; const a = lum(f2), b = lum(bg); return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05); }`;
  const textScan = (root, extra) => `(() => { const out = []; const C = ${CONTRAST}; document.querySelectorAll('${root} *').forEach(e => { if (![...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim())) return; const r = e.getBoundingClientRect(); if (!r.width || !r.height) return; const cs = getComputedStyle(e); if (cs.visibility === 'hidden' || cs.display === 'none' || Number(cs.opacity) === 0) return; const fs = parseFloat(cs.fontSize), ct = C(e); out.push([(e.id || e.className || e.tagName).toString().slice(0, 20), fs, Math.round(ct * 10) / 10, e.textContent.trim().slice(0, 18)]); }); return out; })()`;

  /* ===== item 1: receive undo ===== */
  await rcv(); const rc0 = await rcvRect(); let rf = rc0.rf;
  const sOff = async () => { const o = await frOff(); const fo = await inF(() => { const f = document.getElementById('receiveFrame'); const r = f.getBoundingClientRect(); return [r.left, r.top]; }); return [o[0] + fo[0], o[1] + fo[1]]; };
  const rcl = async (sel) => { const o = await sOff(); const r = await rf.evaluate(s => { const e = document.querySelector(s); if (!e) return null; e.scrollIntoView({ block: 'nearest' }); const q = e.getBoundingClientRect(); return [q.left, q.top, q.width, q.height]; }, sel); if (!r) return false; await page.mouse.click(o[0] + r[0] + r[2] / 2, o[1] + r[1] + r[3] / 2); return true; };
  const addR = async q => { await rcl('#rcvScan'); await page.keyboard.type(q, { delay: 20 }); await sleep(700); await page.keyboard.press('Enter'); await sleep(700); };
  const rLines = () => rf.evaluate(() => document.querySelectorAll('#rcvLines .rcv-line').length);
  const rClear = async () => { let g = 0; while ((await rLines()) > 0 && g++ < 10) { await rcl('#rcvLines .rcv-line:last-child .rcv-del'); await sleep(350); } await rf.evaluate(() => { const s = document.getElementById('rcvScan'); s.value = ''; const u = document.getElementById('rcvScanSug'); u.hidden = true; u.innerHTML = ''; const t = document.getElementById('nxRcvUndoBtn'); }); };
  const snap = () => rf.evaluate(() => [...document.querySelectorAll('#rcvLines .rcv-line')].map(l => ['q', 'qty', 'bonus', 'cost', 'price', 'exp', 'lot'].map(f => (l.querySelector('[data-f=' + f + ']') || {}).value || '').join('|')));
  const setField = async (row, f, v) => { await rcl('#rcvLines .rcv-line:nth-child(' + row + ') [data-f=' + f + ']'); await page.keyboard.press('Control+a'); await page.keyboard.type(v, { delay: 15 }); await page.keyboard.press('Tab'); await sleep(200); };
  const tst = () => rf.evaluate(() => { const t = document.getElementById('nxRcvUndo'); if (!t || t.hidden) return null; const R = e => { const r = e.getBoundingClientRect(); return { l: r.left, t: r.top, r: r.right, b: r.bottom }; }; const hit = (a, b) => Math.min(a.r, b.r) - Math.max(a.l, b.l) > 1 && Math.min(a.b, b.b) - Math.max(a.t, b.t) > 1; const tr = R(t), btn = document.getElementById('nxRcvUndoBtn').getBoundingClientRect(), x = t.querySelector('.nx-ut'); let cov = 0, hdr = 0; document.querySelectorAll('#rcvLines .rcv-line').forEach((l, i) => l.querySelectorAll('.rcv-fld, .rcv-del, .rcv-lbl').forEach(c => { if (c.getClientRects().length && hit(tr, R(c))) { cov++; if (i === 0) hdr++; } })); const ls = document.querySelectorAll('#rcvLines .rcv-line'); return { box: [tr.l, tr.t, tr.r - tr.l, tr.b - tr.t].map(Math.round), btn: [btn.width, btn.height].map(v => Math.round(v * 10) / 10), left: t.querySelector('.nx-ul').textContent.trim(), leftFs: parseFloat(getComputedStyle(t.querySelector('.nx-ul')).fontSize), fs: parseFloat(getComputedStyle(x).fontSize), clipped: x.scrollHeight > x.clientHeight + 1, cov, hdr, lastBottom: ls.length ? Math.round(ls[ls.length - 1].getBoundingClientRect().bottom) : null, txt: x.textContent.trim() }; });
  const rcpts = () => ev(`return JSON.parse(localStorage.getItem('nova-rx-receipts-v1')||'[]')`);
  const prodInfo = () => ev(`const S=window.novaStock; const p=(window.NOVA_DEMO.products||[]).find(x=>/بانادول 24/.test(x.name)); const k=S.keyOf(p); const lots=S.lots(k)||[]; return {key:k, name:p.name, price:p.price, onHand:lots.reduce((a,l)=>a+(Number(l.onHand)||0),0), lots:lots.map(l=>[l.lot,l.expiry,l.onHand])}`);
  const rdlg = () => rf.evaluate(() => { const d = document.getElementById('novaDlg'); return d && d.getClientRects().length ? d.innerText.replace(/\s+/g, ' ') : ''; });
  const rdlgBtn = async label => { const b = await rf.evaluate(l => { const d = document.getElementById('novaDlg'); if (!d) return null; const x = [...d.querySelectorAll('button')].find(e => e.innerText.trim() === l); if (!x) return null; const r = x.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }, label); if (!b) return false; const o = await sOff(); await page.mouse.click(o[0] + b[0], o[1] + b[1]); await sleep(900); return true; };
  const apDlg = async () => { for (const f of [page.mainFrame(), rf]) { if (await f.locator('#novaSaUser').isVisible().catch(() => false)) return f; } return null; };
  const apText = async () => { const f = await apDlg(); return f ? f.evaluate(() => document.getElementById('novaSaleApproval').innerText.replace(/\s+/g, ' ').slice(0, 700)) : ''; };
  const apAnswer = async name => { const f = await apDlg(); if (!f) return false; await f.locator('#novaSaUser').fill(name); await f.locator('#novaSaleApproval [data-sa-ok]').click(); await sleep(1100); return true; };
  const apCancel = async () => { const f = await apDlg(); if (!f) return false; await f.locator('#novaSaleApproval [data-sa-cancel]').click(); await sleep(900); return true; };
  const apErr = async () => { const f = await apDlg(); return f ? f.evaluate(() => (document.querySelector('#novaSaleApproval [data-sa-err]') || {}).innerText || '') : ''; };
  const fillRcv = async (inv, o) => {
    await rcv(); await rClear(); await addR('بانادول'); await sleep(400);
    await rf.locator('#rcvInv').fill(inv); await rf.locator('#rcvSup').selectOption({ label: 'أوميت' });
    const L = rf.locator('.rcv-line').first();
    for (const [f, v] of Object.entries(o)) await L.locator('[data-f="' + f + '"]').fill(v);
    await sleep(300);
  };
  const sec = async (i, name, fn) => { try { await fn(); } catch (e) { atk(i, name + ' — section crashed: ' + String(e && e.message || e).slice(0, 200), false); try { await shotN('95-crash-' + name.replace(/\W/g, '')); M('crash dump', JSON.stringify({ main: (await page.evaluate(() => document.body.innerText)).replace(/\s+/g, ' ').slice(0, 250), rf: (await rf.evaluate(() => document.body.innerText).catch(() => '')).replace(/\s+/g, ' ').slice(0, 250), stack: String(e && e.stack || '').split('\n').slice(0, 4).join(' | ').slice(0, 400) })); } catch (e2) {} } };
  const prodBy = re => ev(`const S=window.novaStock; const p=(window.NOVA_DEMO.products||[]).find(x=>new RegExp(arg).test(x.name)); const k=S.keyOf(p); const lots=S.lots(k)||[]; return {key:k,name:p.name,price:p.price,avail:S.available(k),hasLots:S.hasLots(k),onHand:lots.reduce((a,l)=>a+(Number(l.onHand)||0),0)}`, re);
  const fillRcv2 = async (q, inv, sup, o) => { await inF(() => { const x = document.getElementById('purHistoryDetailOverlay'); if (x) x.remove(); }); await rcv(); await rClear(); await addR(q); await sleep(400); await rf.locator('#rcvInv').fill(inv); await rf.locator('#rcvSup').selectOption({ label: sup }); const L = rf.locator('.rcv-line').first(); for (const [f, v] of Object.entries(o)) await L.locator('[data-f="' + f + '"]').fill(v); await sleep(300); };
  const confirmRcv = async name => { await rcl('#rcvOk'); await sleep(1300); await rdlgBtn('استلم'); await sleep(900); if (name) { await apAnswer(name); await sleep(2500); } };
  const openInv = async inv => { await tab('history'); await sleep(900); await inF(v => { const c = [...document.querySelectorAll('.pur-hist-card')].find(x => x.innerText.includes(v)); if (c) c.scrollIntoView({ block: 'center' }); }, inv); const pos = await inF(v => { const c = [...document.querySelectorAll('.pur-hist-card')].find(x => x.innerText.includes(v)); if (!c) return null; const r = c.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }, inv); if (!pos) return false; const o = await frOff(); await page.mouse.click(o[0] + pos[0], o[1] + pos[1]); await sleep(900); return true; };
  const cancelUI = async (reason, name) => { await fclick('#purHistCancelWhy'); await page.keyboard.type(reason, { delay: 10 }); await fclick('#purHistCancelBtn'); await sleep(1300); let last = ''; if (name) { await apAnswer(name); for (let i = 0; i < 25; i++) { await sleep(100); const t = await inF(() => (document.getElementById('purHistCancelMsg') || {}).innerText || '').catch(() => ''); if (t) last = t; } await sleep(1200); return last; } return inF(() => (document.getElementById('purHistCancelMsg') || {}).innerText || ''); };
  const hitAll = ids => rf.evaluate(ids => { const o = {}; for (const id of ids) { const e = document.getElementById(id); if (!e || !e.getClientRects().length) { o[id] = { ok: false, why: 'not visible' }; continue; } const r = e.getBoundingClientRect(); const pts = [[r.left + 4, r.top + 4], [r.left + r.width / 2, r.top + r.height / 2], [r.right - 4, r.bottom - 4]]; const tops = pts.map(([x, y]) => { const t = document.elementFromPoint(x, y); return t && (t === e || e.contains(t)) ? 1 : (t ? (t.id || t.className || t.tagName) : 0); }); o[id] = { ok: tops.every(v => v === 1), r: [r.left, r.top, r.width, r.height].map(Math.round), tops }; } return o; }, ids);
  const supLogs = async () => (await logAll()).filter(x => x.kind === 'supnew');
  const reenter = async () => { await routePur(); const nvx = await ev(`const b=document.getElementById('novaPurchasesNav'); const r=b.getBoundingClientRect(); return [r.left+r.width/2,r.top+r.height/2]`); await page.mouse.click(nvx[0], nvx[1]); await sleep(3200); await approve('هاني').catch(() => {}); await sleep(2200); fr = purFrame(); await tab('receive'); await sleep(900); rf = page.frames().find(f => /embed=receiving/.test(f.url())); };
  const leftSec = async () => { const t = await ev(`const e=document.querySelector('#nxScopeChip [data-nx-left], #nxAp [data-nx-left]'); return e?e.textContent:''`); const m = /(?:(\d+)\s*س)?\s*(?:(\d+)\s*د)?\s*(\d+)\s*ث/.exec(t || ''); return { t, s: m ? (+(m[1] || 0)) * 3600 + (+(m[2] || 0)) * 60 + (+(m[3] || 0)) : null }; };
  const posOf = ids => rf.evaluate(ids => Object.fromEntries(ids.map(i => { const r = document.getElementById(i).getBoundingClientRect(); return [i, [r.left, r.top, r.width, r.height]]; })), ids);
  const maxDiff = (a, b) => Math.max(...Object.keys(a).map(k => Math.max(...a[k].map((v, j) => Math.abs(v - b[k][j])))));
  const accountsSup = async () => { await page.locator('[data-page="reports"]').first().click(); await sleep(1200); await approve('هاني').catch(() => {}); await sleep(2500); await page.locator('button.nx-item').filter({ hasText: /^\s*الموردين\s*$/ }).first().click(); await sleep(2200); return ev(`const s=document.getElementById('novaSupplierAccountsSection'); if(!s) return null; return {n:(s.querySelector('.nsa-summary')||{}).innerText||'', rows:[...s.querySelectorAll('tbody tr')].map(r=>r.innerText.replace(/\\s+/g,' '))}`); };


  /* ===== helpers R93 ===== */
  const eng = name => ev(`const P=window.__novaSupplierProvider; const s=((P&&P.suppliers())||[]).find(x=>String(x.name).trim()===arg); const L=JSON.parse(localStorage.getItem('nova.supplierAccounts')||'null'); const has=!!(s&&L&&L.suppliers&&L.suppliers[s.id]); if(!s) return {reg:false}; if(!has) return {reg:true,acct:false,id:s.id,bal:0}; const A=window.NovaSupplierAccounts.createSupplierAccounts(localStorage,'nova.supplierAccounts'); return {reg:true,acct:true,id:s.id,bal:A.balance(s.id)}`, name);
  const money = t => { const m = String(t).match(/[\d,]+\.\d\d(?=\s*ج\.م)/g); return m ? Number(m[m.length - 1].replace(/,/g, '')) : null; };
  const rowBal = (acc, name) => { const r = (acc && acc.rows || []).find(x => x.startsWith(name)); if (!r) return null; return money(r.split('فاتورة شراء')[0]); };
  const totalOwed = acc => { const m = acc && /إجمالي المستحق للموردين:\s*([\d,]+\.\d\d)/.exec(acc.n || ''); return m ? Number(m[1].replace(/,/g, '')) : null; };
  const accNames = acc => ((acc && acc.rows) || []).map(x => x.split(/\s+(?:مورد جديد|[\d,]+\.\d\d ج\.م)/)[0].trim());
  const reloadApp = async () => { await page.reload({ waitUntil: 'load' }); await sleep(4500); };
  const histCard = async inv => inF(v => { const c = [...document.querySelectorAll('.pur-hist-card')].find(x => x.innerText.includes(v)); return c ? c.innerText.replace(/\s+/g, ' ') : null; }, inv);
  const dlgTxt = () => inF(() => { const o = document.getElementById('purHistoryDetailOverlay'); return o ? o.innerText.replace(/\s+/g, ' ') : ''; });
  const dlgStatus = () => inF(() => { const o = document.getElementById('purHistoryDetailOverlay'); const s = o && o.querySelector('.pur-hist-summary-bar .st'); return s ? s.innerText.trim() : null; });
  const canclLogs = inv => logAll().then(a => a.filter(x => x.kind === 'rcvcancel' && String(x.ref || '').includes(inv)));


  /* ===== item 4: one supplier list, identical in Receive and Accounts ===== */
  const rcvOpts = async () => { await rcv(); await sleep(400); return rf.evaluate(() => [...document.querySelectorAll('#rcvSup option')].map(o => o.textContent.trim()).filter(t => t && t !== 'اختر المورد' && !/مورد جديد$/.test(t))); };
  const sameSet = (a, b) => a.length === b.length && a.every(x => b.includes(x));
  const newSupInRcv = async name => { await rcv(); await rf.locator('#rcvSup').selectOption('__new'); await sleep(300); await rf.locator('#rcvSupNew').fill(name); await rf.locator('#rcvSupAdd').click(); await sleep(1300); await apAnswer('هاني'); await sleep(2200); };
  /* ===== R95 item 1: every approval gate is fully opaque — nothing readable behind it, at any dimming ===== */
  const { writeFileSync } = await import('node:fs');
  const BG = 'rgb(11, 14, 18)';
  const gateCheck = async name => {
    const g = await page.evaluate(() => {
      const ov = document.getElementById('novaSaleApproval'); if (!ov || !ov.getClientRects().length) return { open: false };
      const cs = getComputedStyle(ov); const m = /rgba?\(([^)]+)\)/.exec(cs.backgroundColor)[1].split(',').map(x => Number(x)); const a = m.length > 3 ? m[3] : 1;
      const form = ov.firstElementChild, fr = form.getBoundingClientRect(), r = ov.getBoundingClientRect(), VW = innerWidth, VH = innerHeight;
      const xs = [4, VW * .1, VW * .25, VW * .4, VW * .5, VW * .6, VW * .75, VW * .9, VW - 4], ys = [4, VH * .1, VH * .25, VH * .4, VH * .5, VH * .6, VH * .75, VH * .9, VH - 4];
      let n = 0; const bad = [];
      for (const x of xs) for (const y of ys) { if (x >= fr.left - 2 && x <= fr.right + 2 && y >= fr.top - 2 && y <= fr.bottom + 2) continue; n++; const t = document.elementFromPoint(x, y); if (t !== ov) bad.push([Math.round(x), Math.round(y), t ? (t.id || t.tagName) : 'null']); }
      return { open: true, bg: cs.backgroundColor, alpha: a, opacity: cs.opacity, cover: [r.left, r.top, r.width, r.height].map(Math.round), vp: [VW, VH], form: [fr.left, fr.top, fr.width, fr.height].map(Math.round), n, bad, text: ov.innerText.replace(/\s+/g, ' '), parentIsBody: ov.parentElement === document.body };
    });
    const inFrames = []; for (const f of page.frames()) { if (f === page.mainFrame()) continue; if (await f.locator('#novaSaUser').isVisible().catch(() => false)) inFrames.push(f.url().slice(-30)); }
    if (g.open) { await shotN('95-gate-' + name); if (SHOTS) writeFileSync(`${SHOTS}/r70-95-gate-${name}-${W}.json`, JSON.stringify({ form: g.form, vp: g.vp, bg: g.bg })); }
    return Object.assign(g, { inFrames });
  };
  const gateOk = (i, name, g) => {
    atk(i, 'S-1 gate «' + name + '» is open in the TOP window over the whole app (' + JSON.stringify(g.cover) + ' of ' + JSON.stringify(g.vp) + '; not inside an iframe: ' + JSON.stringify(g.inFrames) + ')', !!g.open && g.parentIsBody && g.cover[0] === 0 && g.cover[1] === 0 && g.cover[2] === g.vp[0] && g.cover[3] === g.vp[1] && g.inFrames.length === 0, JSON.stringify(g));
    atk(i, 'S-1 gate «' + name + '» backdrop is a SOLID colour (' + g.bg + ', alpha ' + g.alpha + ', opacity ' + g.opacity + ')', g.open && g.bg === BG && g.alpha === 1 && g.opacity === '1', JSON.stringify(g));
    atk(i, 'S-1 gate «' + name + '»: all ' + g.n + ' probe points outside the dialog hit the backdrop itself — no page, iframe, total or name is on top of it (' + JSON.stringify(g.bad.slice(0, 4)) + ')', g.open && g.n > 40 && g.bad.length === 0, JSON.stringify(g.bad.slice(0, 6)));
  };
  const clearAp = async () => { await ev(`localStorage.removeItem('nx-scope-ap'); sessionStorage.removeItem('nx-scope-ap'); return 1`); await reloadApp(); };
  const cashierRefused = async (i, name) => { await apAnswer('منى علي'); await sleep(700); const er = await apErr(); atk(i, 'S-1 gate «' + name + '»: the cashier\'s own name is still refused («' + er.slice(0, 70) + '»)', /الكاشير/.test(er), er); };
  const navTo = async sel => { await page.locator(sel).first().click(); await sleep(1500); };

  /* ===== R96 helpers ===== */
  const scopesNow = () => ev(`return ['products','tools','receiving','purch','reports'].filter(k=>!!window.__nxK.scGet(k)).join(',')`);
  const gateOpen = () => page.evaluate(() => { const o = document.getElementById('novaSaleApproval'); return !!o && o.getClientRects().length > 0; });
  const gateAny = async () => { if (await gateOpen()) return true; for (const f of page.frames()) { if (f !== page.mainFrame() && await f.locator('#novaSaUser').isVisible().catch(() => false)) return true; } return false; };
  const shellOpen = () => ev(`return !!(window.novaPurShell && window.novaPurShell.isOpen && window.novaPurShell.isOpen())`);
  const waitGate = async (ms = 7000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await gateAny()) return true; await sleep(250); } return false; };
  const doorOrders = async () => { await routePur(); const nvx = await ev(`const b=document.getElementById('novaPurchasesNav'); const r=b.getBoundingClientRect(); return [r.left+r.width/2,r.top+r.height/2]`); await page.mouse.click(nvx[0], nvx[1]); await sleep(1500); };
  const leftMs = sc => ev(`const o=window.__nxK.scGet(arg); return o? o.exp-Date.now() : null`, sc);
  const hardLock = async () => { await ev(`window.__nxK.lock(); return 1`); await sleep(500); while (await gateAny()) { await apCancel(); await sleep(500); } };
  const mm = ms => ms == null ? 'none' : Math.round(ms / 60000 * 10) / 10 + ' min';
  const fixedClear = async () => { await sleep(300); };
  const R96 = process.env.SHOTS_PREFIX || '96';

  /* ===== R96 item 1: ORDERS approval no longer opens stock / purchase price / margin; stock is its own short gate ===== */
  await sec(0, 'S1', async () => {
    await clearAp(); await doorOrders();
    let g = await gateCheck('r96-orders'); atk(0, 'S1 the Orders door asks for its approval first', !!g.open, JSON.stringify(g).slice(0, 200));
    await apAnswer('هاني'); await sleep(3000); fr = purFrame();
    let keys = await scopesNow(); const lo = await leftMs('purch');
    M('after the ORDERS approval: open scopes / left', keys + ' / ' + mm(lo));
    atk(0, 'S1 the Orders approval opens ONLY the orders family (' + keys + ') — not stock, not tools', /purch|receiving/.test(keys) && !/products|tools/.test(keys), keys);
    atk(0, 'S1 the Orders approval keeps its long life (' + mm(lo) + ' ≥ 11 h)', lo > 11 * 3600e3, String(lo));
    /* with Orders approved + open: ask for the stock */
    await page.locator('[data-page="products"]').first().click(); await sleep(1600);
    const pgBehind = await page$(); const shellNow = await shellOpen();
    g = await gateCheck('r96-stock'); atk(0, 'S1 Orders approved + press the stock door → an approval gate opens (open=' + g.open + ', page behind=' + pgBehind + ')', !!g.open, JSON.stringify(g).slice(0, 220));
    gateOk(0, 'المخزون بعد اعتماد الطلبات (stock after the Orders approval)', g);
    atk(0, 'S1 the stock gate says it is its own approval, 10 minutes, and that the Orders approval does not open it («' + g.text.slice(0, 260) + '»)', /10 دقايق/.test(g.text) && /الطلبات/.test(g.text) && !/12 ساعة/.test(g.text.split('المعتمد')[0] || ''), g.text);
    atk(0, 'S1 nothing of the stock page is reachable behind the gate: the active page is not «products» (' + pgBehind + ')', pgBehind !== 'products', String(pgBehind));
    await cashierRefused(0, 'r96-stock');
    await apAnswer('هاني'); await sleep(3200);
    keys = await scopesNow(); const ls = await leftMs('products');
    atk(0, 'S1 after the stock approval the stock opens (page=' + (await page$()) + ') and its door is short: ' + mm(ls) + ' (≤ 10 min)', (await page$()) === 'products' && ls > 0 && ls <= 600e3 + 1500, keys + ' ' + ls);
    atk(0, 'S1 the stock approval did not shorten or drop the Orders approval (' + keys + ')', /purch|receiving/.test(keys) && /products/.test(keys), keys);
    await shotN('96-stock-open');
    /* while stock is approved, Orders still opens with no new gate */
    await doorOrders(); const gOrd = await gateAny();
    atk(0, 'S1 with both approved, the Orders door opens with NO gate (gate=' + gOrd + ', shell=' + (await shellOpen()) + ')', !gOrd && (await shellOpen()), '');
    /* stock approval ENDS (time): stock locks again, Orders stays open */
    await expireScope('products');
    await page.locator('[data-page="products"]').first().click(); await sleep(1600);
    const gEnd = await gateAny(); keys = await scopesNow();
    atk(0, 'S1 after the stock approval ended, the stock door asks again (gate=' + gEnd + ', open scopes=' + keys + ')', gEnd && !/products/.test(keys) && /purch|receiving/.test(keys), keys);
    await apCancel(); await sleep(1500);
    await doorOrders(); const gOrd2 = await gateAny();
    atk(0, 'S1 …and the Orders door still opens with no gate after the stock one ended (gate=' + gOrd2 + ')', !gOrd2 && (await shellOpen()), '');
    /* stock approval LOCKED by hand (the «قفل» pill on the stock page): stock closes, Orders stays */
    await page.locator('[data-page="products"]').first().click(); await sleep(1500); if (await gateAny()) { await apAnswer('هاني'); await sleep(3000); }
    const pill = page.locator('#nxApLock').first(); const hasPill = await pill.isVisible().catch(() => false);
    atk(0, 'S1 the stock page shows the «قفل» pill while approved (' + hasPill + ')', hasPill, '');
    if (hasPill) { await pill.click(); await sleep(1800); }
    keys = await scopesNow(); const gLock = await gateAny();
    atk(0, 'S1 «قفل» on the stock page locks stock but NOT the Orders (open scopes=' + keys + ', gate asked=' + gLock + ')', !/products/.test(keys) && /purch|receiving/.test(keys), keys);
    while (await gateAny()) { await apCancel(); await sleep(800); }
    /* a reload: Orders survives (12 h), stock must be asked again */
    await reloadApp(); await sleep(1500);
    keys = await scopesNow();
    atk(0, 'S1 after a reload the Orders approval is still there and the stock one is not (' + keys + ')', /purch|receiving/.test(keys) && !/products/.test(keys), keys);
    await page.locator('[data-page="products"]').first().click(); await sleep(1600);
    atk(0, 'S1 after the reload the stock door asks again (gate=' + (await gateAny()) + ')', await gateAny(), '');
    await apCancel(); await sleep(1200);
    M('purchase price / margin on the cashier device with only the Orders approval', JSON.stringify(await ev(`const t=document.body.innerText; return {margin:/الهامش|هامش/.test(t), pct:(t.match(/\\d+(\\.\\d+)?\\s*%/g)||[]).slice(0,5), activePage:document.body.dataset.activePage}`)));
  });
  /* ===== R96 item 2: cancelling ANY door gate = straight back to the sale screen, one press, no chain of gates ===== */
  await sec(1, 'S2', async () => {
    const doors = [['الطلبيات', null, 'orders'], ['المخزون', '[data-page="products"]', 'stock'], ['الحسابات', '[data-page="reports"]', 'accounts'], ['الوردية', '[data-page="shift"]', 'shift'], ['العملاء', '[data-page="customers"]', 'customers']];
    const endState = async () => ({ gate: await gateAny(), page: await page$(), shell: await shellOpen() });
    for (const [label, sel, tag] of doors) {
      await clearAp(); await toSale(); await sleep(600);
      if (sel && !(await page.locator(sel).first().isVisible().catch(() => false))) { M('door «' + label + '» has no visible button here — skipped', ''); continue; }
      if (sel) { await page.locator(sel).first().click(); await sleep(1500); } else await doorOrders();
      const opened = await gateAny(); if (!opened) { M('door «' + label + '» opened without a gate (not approval-gated here)', await page$()); continue; }
      const g = await gateCheck('r96-cancel-' + tag); let clicks = 0;
      await page.locator('#novaSaleApproval [data-sa-cancel]').click(); clicks++; await sleep(1800);
      const s1 = await endState(); await sleep(3500); const s2 = await endState();
      atk(1, 'S2 door «' + label + '»: ONE press on cancel (' + clicks + ') → the sale screen, no second gate, no Orders shell (' + JSON.stringify(s1) + ' → 3.5 s later ' + JSON.stringify(s2) + ')', clicks === 1 && s1.page === 'sale' && !s1.gate && !s1.shell && s2.page === 'sale' && !s2.gate && !s2.shell, JSON.stringify([s1, s2]));
    }
    /* the chain Nova hit: stock page approved → Orders opened over it → the Orders approval ends → cancel on its gate must land on SALE, not on a stock gate */
    await clearAp(); await toSale(); await page.locator('[data-page="products"]').first().click(); await sleep(1500); await apAnswer('هاني'); await sleep(2800);
    await doorOrders(); if (await gateAny()) { await apAnswer('هاني'); await sleep(3000); }
    atk(1, 'S2 chain set-up: stock page behind (approved) and the Orders shell open (' + (await shellOpen()) + ', scopes ' + (await scopesNow()) + ')', await shellOpen(), '');
    await expireScope('purch'); await expireScope('receiving'); await expireScope('products'); await expireScope('tools');
    const asked = await waitGate(9000); const g2 = asked ? await gateCheck('r96-cancel-chain') : { open: false };
    atk(1, 'S2 chain: when the approvals end, ONE gate is asked (' + asked + ')', asked, '');
    if (asked) {
      const t0 = await ev(`return (document.getElementById('novaSaleApproval')||{innerText:''}).innerText.replace(/\\s+/g,' ').slice(0,90)`); M('chain gate asks', t0);
      await apCancel(); await sleep(1800); const c1 = await endState(); await sleep(4000); const c2 = await endState();
      atk(1, 'S2 chain: ONE cancel press → the sale screen, no stock gate behind it, shell closed (' + JSON.stringify(c1) + ' → 4 s later ' + JSON.stringify(c2) + ')', c1.page === 'sale' && !c1.gate && !c1.shell && c2.page === 'sale' && !c2.gate && !c2.shell, JSON.stringify([c1, c2]));
    }
    /* the same chain, but the gate is the Orders one asked after a hand «قفل» */
    await clearAp(); await toSale(); await doorOrders(); if (await gateAny()) { await apAnswer('هاني'); await sleep(3000); }
    await ev(`window.__nxK.lock(); return 1`); const asked2 = await waitGate(9000);
    if (asked2) { await apCancel(); await sleep(1800); const d1 = await endState(); await sleep(3500); const d2 = await endState(); atk(1, 'S2 after a hand «قفل» with the Orders open: ONE cancel → sale, nothing else asked (' + JSON.stringify(d1) + ' → ' + JSON.stringify(d2) + ')', d1.page === 'sale' && !d1.gate && !d1.shell && d2.page === 'sale' && !d2.gate && !d2.shell, JSON.stringify([d1, d2])); }
    else { const e1 = await endState(); atk(1, 'S2 after a hand «قفل» with the Orders open the app leaves to the sale screen with no gate chain (' + JSON.stringify(e1) + ')', e1.page === 'sale' && !e1.gate && !e1.shell, JSON.stringify(e1)); }
    /* action gates (receive confirm / reconcile / delete) are not doors: a cancel just closes the dialog and keeps the screen — recorded, not changed */
    M('decision', 'action gates (confirm receive, cancel invoice, reconcile, delete, price entry) close on cancel and keep their screen; only DOOR gates return to the sale screen');
  });
  /* ===== R96 item 4b: reconcile dialog with NON-MATCHING balances — before the approval it shows the supplier name and the cancelled-invoice COUNT only ===== */
  const SUP4 = 'مورد مطابقة R96';
  const secTxt96 = () => ev(`const s=document.getElementById('novaSupplierAccountsSection'); return s?s.innerText.replace(/\\s+/g,' '):''`);
  const reconBtn96 = name => page.locator('#novaSupplierAccountsSection tbody tr').filter({ hasText: name }).locator('[data-nsa-act="recon"]').first();
  await sec(3, 'S4-recon', async () => {
    await reenter(); await newSupInRcv(SUP4); await sleep(800);
    await fillRcv2('بانادول 24', 'R96-A1', SUP4, { qty: '1', cost: '3.33', exp: '12/27', lot: 'A96' }); await confirmRcv('هاني');
    await fillRcv2('بانادول 24', 'R96-A2', SUP4, { qty: '1', cost: '4.44', exp: '12/27', lot: 'B96' }); await confirmRcv('هاني');
    await fillRcv2('بانادول 24', 'R96-A3', SUP4, { qty: '1', cost: '7.77', exp: '12/27', lot: 'C96' }); await confirmRcv('هاني');
    for (const inv of ['R96-A2', 'R96-A3']) { await openInv(inv); await fclick('#purHistCancelWhy'); await page.keyboard.type('إلغاء اختبار R96', { delay: 10 }); await fclick('#purHistCancelBtn'); await sleep(1500); await apAnswer('هاني'); await sleep(3500); }
    const ids = (await rcpts()).filter(r => ['R96-A2', 'R96-A3'].includes(r.invoice) && r.cancelled).map(r => r.id);
    atk(3, 'S4 two of the three invoices are cancelled (' + ids.length + ')', ids.length === 2, JSON.stringify(ids));
    /* bring the supplier account back into the OLD (non-matching) state: the two cancelled invoices still stand in the balance */
    await ev(`const L=JSON.parse(localStorage.getItem('nova.supplierAccounts')); L.moves=L.moves.filter(m=>!(m.type==='reversal'&&arg.includes(m.target))); localStorage.setItem('nova.supplierAccounts', JSON.stringify(L)); return 1`, ids);
    await clearAp(); const accB = await accountsSup();
    const balB = rowBal(accB, SUP4), totB = totalOwed(accB); M('before: ' + SUP4 + ' ' + balB + ' / all suppliers ' + totB, JSON.stringify(accB.rows));
    atk(3, 'S4 the balances do NOT match: the supplier shows 15.54 (3.33 + 4.44 + 7.77) where the live invoices are worth 3.33 (shown ' + balB + ')', Math.abs(balB - 15.54) < 0.005, JSON.stringify(accB.rows));
    await reconBtn96(SUP4).click(); await sleep(1500);
    const g = await gateCheck('r96-reconcile'); gateOk(3, 'مطابقة رصيد (reconcile, non-matching)', g);
    const nums = g.text.split(SUP4).join('«اسم المورد»').match(/\d+(?:[.,]\d+)?/g) || [];
    M('reconcile dialog text BEFORE the approval', g.text.slice(0, 320)); M('numbers found in it', JSON.stringify(nums));
    atk(3, 'S4 BEFORE the approval the dialog shows the supplier name and the count of cancelled invoices only: numbers in it (the supplier\'s name excluded) = ' + JSON.stringify(nums) + ' (must be just the count «2»)', g.text.includes(SUP4) && nums.length === 1 && nums[0] === '2' && /ملغية/.test(g.text), g.text);
    atk(3, 'S4 BEFORE the approval none of 15.54 / 3.33 / 7.77 / 4.44 / 12.21 / any money figure is on the screen (' + !/15\.54|3\.33|7\.77|4\.44|12\.21|\d+\.\d\d/.test(g.text) + ')', !/15\.54|3\.33|7\.77|4\.44|12\.21|\d+\.\d\d/.test(g.text), g.text);
    await cashierRefused(3, 'r96-reconcile'); await apAnswer('هاني'); await sleep(2600);
    const flash = await secTxt96(); await shotN('96-reconcile-after');
    atk(3, 'S4 AFTER the approval the figures appear: before → after («' + (flash.match(/اتطابق رصيد[^.]*\./) || [''])[0].slice(0, 160) + '»)', /15\.54/.test(flash) && /3\.33/.test(flash) && /اتطابق/.test(flash), flash.slice(0, 300));
    const accA = await accountsSup(); const balA = rowBal(accA, SUP4), totA = totalOwed(accA);
    atk(3, 'S4 reconcile did its work: supplier ' + balB + ' → ' + balA + ', all suppliers ' + totB + ' → ' + totA, Math.abs(balA - 3.33) < 0.005 && Math.abs((totB - totA) - 12.21) < 0.005, JSON.stringify(accA.rows));
    await reenter();
  });
  /* ===== R96 item 3: «تفاصيل فاتورة الشراء» — every number readable (contrast) at this width, light and dark ===== */
  const NUMR = `
const lum=c=>{const a=c.map(v=>{v/=255;return v<=0.03928?v/12.92:Math.pow((v+0.055)/1.055,2.4)});return 0.2126*a[0]+0.7152*a[1]+0.0722*a[2]};
const parse=s=>{const m=s.match(/rgba?\\(([^)]+)\\)/);if(!m)return null;const p=m[1].split(/[ ,\\/]+/).map(x=>parseFloat(x));return {r:p[0],g:p[1],b:p[2],a:p.length>3?p[3]:1}};
const bgOf=e=>{let x=e;while(x&&x.nodeType===1){const c=parse(getComputedStyle(x).backgroundColor);if(c&&c.a>0.85)return [c.r,c.g,c.b];x=x.parentElement}return [255,255,255]};
const ratioOf=e=>{const cs=getComputedStyle(e);const f=parse(cs.color);const bg=bgOf(e);const fo=f.a<1?[f.r*f.a+bg[0]*(1-f.a),f.g*f.a+bg[1]*(1-f.a),f.b*f.a+bg[2]*(1-f.a)]:[f.r,f.g,f.b];const l1=lum(fo),l2=lum(bg);return {ratio:(Math.max(l1,l2)+0.05)/(Math.min(l1,l2)+0.05),color:cs.color,bg:'rgb('+bg.map(Math.round).join(',')+')'}};
const ov=document.getElementById('purHistoryDetailOverlay'); if(!ov) return null;
const out={}; const sels={summaryValues:'.pur-hist-summary-bar b',summaryLabels:'.pur-hist-summary-bar small',lineTotals:'.pur-hist-line-tot',lineNames:'.pur-hist-line-top b',lineMetaValues:'.pur-hist-line-meta b',lineMetaLabels:'.pur-hist-line-meta span'};
for(const k in sels){const els=[...ov.querySelectorAll(sels[k])].filter(e=>e.getClientRects().length&&e.textContent.trim());const rs=els.map(ratioOf);out[k]={n:els.length,min:rs.length?Math.round(Math.min(...rs.map(r=>r.ratio))*100)/100:null,sample:els[0]?[els[0].textContent.trim().slice(0,22),rs[0].color,rs[0].bg]:null};}
const dlg=ov.querySelector('.pur-hist-dlg'); const r=dlg.getBoundingClientRect(); out.dlg=[Math.round(r.left),Math.round(r.top),Math.round(r.width),Math.round(r.height)]; out.theme=document.documentElement.getAttribute('data-nova-theme');
return out;`;
  const detailsMeasure = tag => fr.evaluate(new Function(NUMR));
  const frCtr = () => fr.evaluate(new Function('arg', CTR), { root: '#purHistoryDetailOverlay .pur-hist-dlg', min: 4.5 });
  await sec(2, 'S3', async () => {
    for (const theme of ['light']) { /* the app is light-only since 2026-12-05 (index.html: resolved() always returns 'light') — there is no dark theme to measure */
      await ev(`localStorage.setItem('nova-theme', arg); return 1`, theme); await reloadApp(); await sleep(800); await reenter(); await sleep(600);
      const ok = await openInv('R96-A1'); await sleep(900);
      const m = await detailsMeasure(theme), off = await frCtr();
      M('details (' + theme + ') per-group min contrast', JSON.stringify(m)); M('details (' + theme + ') text below 4.5:1', JSON.stringify(off.slice(0, 8)));
      await shotN('96-details-' + theme);
       atk(2, 'S3 [' + theme + '] the page really is in the «' + theme + '» theme (' + (m && m.theme) + ')', !!m && m.theme === theme, ''); atk(2, 'S3 [' + theme + '] the invoice details window opens (' + ok + ') with its figures (summary ' + (m && m.summaryValues.n) + ', line totals ' + (m && m.lineTotals.n) + ', line values ' + (m && m.lineMetaValues.n) + ')', !!ok && !!m && m.summaryValues.n >= 3 && m.lineTotals.n >= 1 && m.lineMetaValues.n >= 3, JSON.stringify(m));
      for (const [k, lbl] of [['summaryValues', 'summary figures (total, count, …)'], ['lineTotals', 'line totals'], ['lineMetaValues', 'quantity / price / lot values'], ['lineNames', 'item names'], ['summaryLabels', 'summary labels'], ['lineMetaLabels', 'line labels']]) atk(2, 'S3 [' + theme + '] ' + lbl + ': lowest contrast ' + (m && m[k].min) + ':1 (≥ 4.5 required; sample ' + JSON.stringify(m && m[k].sample) + ')', !!m && m[k].n > 0 && m[k].min >= 4.5, JSON.stringify(m && m[k]));
      atk(2, 'S3 [' + theme + '] no text anywhere in the window is below 4.5:1 (' + off.length + ' found)', off.length === 0, JSON.stringify(off.slice(0, 6)));
      await inF(() => { const x = document.getElementById('purHistoryDetailOverlay'); if (x) x.remove(); });
    }
    await ev(`localStorage.removeItem('nova-theme'); return 1`); await reloadApp(); await sleep(800); await reenter();
  });
  /* ===== R96 item 4a: the corrected old line is STRUCK THROUGH (text and correction kept) in the item movement list and the activity log ===== */
  const strikeInfo = sel => page.evaluate(sel => [...document.querySelectorAll(sel)].filter(e => e.getClientRects().length).map(e => { const cs = getComputedStyle(e), r = e.getBoundingClientRect(); return { t: e.textContent.slice(0, 70), line: cs.textDecorationLine, thick: cs.textDecorationThickness, color: cs.textDecorationColor, op: cs.opacity, box: [Math.round(r.left), Math.round(r.top), Math.round(r.width), Math.round(r.height)] }; }), sel);
  const strikePx = async (box) => { /* a real screenshot of the struck text: the fraction of its width crossed by a coloured line in ONE pixel row */
    const buf = await page.screenshot({ clip: { x: Math.max(0, box[0]), y: Math.max(0, box[1]), width: Math.max(4, box[2]), height: Math.max(4, box[3]) } });
    return page.evaluate(async b64 => { const img = new Image(); img.src = 'data:image/png;base64,' + b64; await img.decode(); const c = document.createElement('canvas'); c.width = img.width; c.height = img.height; const x = c.getContext('2d'); x.drawImage(img, 0, 0); const d = x.getImageData(0, 0, c.width, c.height).data; let best = 0, bestRow = -1; for (let y = 0; y < c.height; y++) { let n = 0; for (let i = 0; i < c.width; i++) { const o = (y * c.width + i) * 4, r = d[o], g = d[o + 1], b = d[o + 2]; if (r > 150 && r - g > 55 && r - b > 55) n++; } if (n > best) { best = n; bestRow = y; } } return { w: c.width, h: c.height, best, bestRow, frac: Math.round(best / c.width * 100) / 100 }; }, buf.toString('base64'));
  };
  await sec(3, 'S4-strike', async () => {
    const PA = await prodBy('بانادول إكسترا|PANADOL EXTRA 24TAB'), PB = await ev(`const S=window.novaStock; const p=(window.NOVA_DEMO.products||[]).find(x=>Number(x.price)>0&&!/بانادول|PANADOL|تجريبي|اختبار|\\[/i.test(x.name)&&String(x.name).length<40); const k=S.keyOf(p); return {key:k,name:p.name,price:p.price}`);
    const sellA = Number(PA.price).toFixed(2), sellB = Number(PB.price).toFixed(2);
    const day = new Date(); const iso = (h, m) => new Date(day.getFullYear(), day.getMonth(), day.getDate(), h, m, 0).toISOString();
    const T0 = { a: iso(11, 35), b1: iso(10, 0), b2: iso(11, 36), b3: iso(12, 0) };
    const seed = [
      { at: T0.a, key: PA.key, ref: PA.name, chg: 'سعر الشراء (الكتالوج): من «' + sellA + '» إلى «9.93»', why: 'استلام فاتورة OLD-1135' },
      { at: T0.b1, key: PB.key, ref: PB.name, chg: 'سعر الشراء (الكتالوج): من «غير مسجّل» إلى «8.00»', why: 'استلام فاتورة OLD-1000' },
      { at: T0.b2, key: PB.key, ref: PB.name, chg: 'سعر الشراء (الكتالوج): من «' + sellB + '» إلى «9.93»', why: 'استلام فاتورة OLD-1136' },
      { at: T0.b3, key: PB.key, ref: PB.name, chg: 'سعر الشراء (الكتالوج): من «9.93» إلى «11.00»', why: 'استلام فاتورة OLD-1200' }
    ];
    await ev(`const a=JSON.parse(localStorage.getItem('nova-rx-activity-v1')||'[]'); const ie=JSON.parse(localStorage.getItem('nova-rx-item-events-v1')||'[]');
      arg.forEach(s=>{ a.push({at:s.at,by:'منى علي',kind:'pcost',ref:s.ref,amount:null,note:'',ap:'هاني',unv:true,why:s.why,chg:s.chg,key:s.key}); ie.push({at:Date.parse(s.at),k:s.key,kind:'pcost',by:'منى علي',ap:'هاني',unv:true,chg:s.chg,why:s.why,item:s.ref}); });
      a.sort((x,y)=>String(y.at).localeCompare(String(x.at))); localStorage.setItem('nova-rx-activity-v1',JSON.stringify(a)); localStorage.setItem('nova-rx-item-events-v1',JSON.stringify(ie)); return a.length`, seed);
    const snapOld = async () => (await logAll()).filter(x => x.kind === 'pcost' && /OLD-/.test(x.why || ''));
    const old0 = await snapOld(); await reloadApp(); await sleep(1500);
    await goStock('هاني'); await sleep(900);
    await ev(`window.__nxK.openLog(); return 1`); await sleep(1800);
    const rowsOf = () => page.evaluate(() => [...document.querySelectorAll('#nxActLog tbody tr')].map(r => ({ t: r.innerText.replace(/\s+/g, ' '), del: !!r.querySelector('del'), fix: !!r.querySelector('.nx-al-fix') })));
    const R = await rowsOf(); const rowA = R.find(r => r.t.includes('OLD-1135')), rowOk = R.find(r => r.t.includes('OLD-1200'));
    await page.evaluate(() => { const d = [...document.querySelectorAll('#nxActLog del')][0]; if (d) d.scrollIntoView({ block: 'center' }); }); await sleep(400);
    const info = await strikeInfo('#nxActLog del'); M('activity log struck text', JSON.stringify(info.slice(0, 3)));
    atk(3, 'S4 activity log: the 11:35 line keeps its ORIGINAL text and the correction beside it («' + (rowA && rowA.t.slice(0, 150)) + '»)', !!rowA && rowA.t.includes('إلى «9.93»') && rowA.t.includes('من «' + sellA + '»') && /مصحَّح/.test(rowA.t) && /غير مسجّل/.test(rowA.t), JSON.stringify(rowA));
    atk(3, 'S4 activity log: the old text is struck through by CSS (text-decoration-line «' + (info[0] && info[0].line) + '», thickness ' + (info[0] && info[0].thick) + ')', info.length >= 2 && info.every(i => i.line === 'line-through' && parseFloat(i.thick) >= 2 && Number(i.op) >= 0.7), JSON.stringify(info));
    const px = info.length ? await strikePx(info[0].box) : null; M('activity log strike, measured on a screenshot of the text', JSON.stringify(px));
    atk(3, 'S4 activity log: on a real screenshot a coloured line crosses ' + (px && Math.round(px.frac * 100)) + '% of the old text width in one pixel row (≥ 80%)', !!px && px.frac >= 0.8, JSON.stringify(px));
    atk(3, 'S4 activity log: a TRUE line (OLD-1200) is not struck (del=' + (rowOk && rowOk.del) + ')', !!rowOk && !rowOk.del, JSON.stringify(rowOk));
    await shotN('96-strike-log');
    const old1 = await snapOld(); atk(3, 'S4 nothing was rewritten: the 4 old lines are byte-for-byte the same (' + old1.length + ')', old1.length === 4 && JSON.stringify(old1) === JSON.stringify(old0), '');
    await ev(`document.getElementById('nxActLog')&&document.getElementById('nxActLog').remove(); return 1`);
    /* the item's movement list (item card) */
    await typeQ(PA.name.slice(0, 12)); await sleep(700);
    await openItem(PA.name.slice(0, 14)); await sleep(900);
    await page.locator('.nova-ic-dialog summary').last().click().catch(() => {}); await sleep(700);
    await page.evaluate(() => { const d = document.querySelector('.nova-ic-dialog .nova-ic-del'); if (d) d.scrollIntoView({ block: 'center' }); }); await sleep(400);
    const ci = await strikeInfo('.nova-ic-dialog .nova-ic-del'); M('item movement struck text', JSON.stringify(ci.slice(0, 2)));
    const rowTxt = await ev(`const d=document.querySelector('.nova-ic-dialog .nova-ic-del'); const tr=d&&d.closest('tr'); return tr?tr.innerText.replace(/\\s+/g,' '):null`);
    atk(3, 'S4 item movement: the old line is in the list, struck, with its original text and the right «before» («' + (rowTxt || '').slice(0, 170) + '»)', !!rowTxt && rowTxt.includes('إلى «9.93»') && /مصحَّح/.test(rowTxt) && /غير مسجّل/.test(rowTxt), String(rowTxt));
    atk(3, 'S4 item movement: struck by CSS (' + (ci[0] && ci[0].line) + ', ' + (ci[0] && ci[0].thick) + ')', ci.length >= 1 && ci.every(i => i.line === 'line-through' && parseFloat(i.thick) >= 2), JSON.stringify(ci));
    const px2 = ci.length ? await strikePx(ci[0].box) : null; M('item movement strike, measured on a screenshot', JSON.stringify(px2));
    atk(3, 'S4 item movement: on a real screenshot a coloured line crosses ' + (px2 && Math.round(px2.frac * 100)) + '% of the old text (≥ 80%)', !!px2 && px2.frac >= 0.8, JSON.stringify(px2));
    await shotN('96-strike-card'); await closeWin();
  });
}
console.log('console errors:', JSON.stringify(errors.slice(0, 3)));
const bad = A.flat().filter(x => !x).length; console.log(bad ? `FAIL ${bad}` : 'ALL PASS ' + A.flat().length); await browser.close(); process.exit(bad ? 1 : 0);
