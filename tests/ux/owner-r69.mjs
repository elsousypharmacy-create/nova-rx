// OWNER-R69 (competitor review, member 4 of 4, round 2): real mouse + real keyboard at FB_W x FB_H (1366x768 and 1920x959). One block per item (ONLY=n runs one). Every assert prints what it measured. Preview only; NOT measured here: real supplier/server import, real printing (window.print is stubbed), a live delivery server, comprehensive/old suites (run last, after all screens).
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
const shotN = async n => { if (SHOTS) await page.screenshot({ path: `${SHOTS}/r69-${n}-${W}.png` }); };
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
/* R69 fixtures (made with the app's own API): explicit test flag items, fractional balance, extra barcodes, duplicate purchase drafts */
await page.evaluate(() => {
  const C = window.novaCatalogApi, S = window.novaStock, U = window.novaUnits, day = n => new Date(Date.now() + n * 864e5).toISOString().slice(0, 10);
  const mk = (o, lots) => { const r = C.addItem(o); if (!r.ok) return null; (lots || []).forEach(l => S.addLot({ key: S.keyOf(r.item), name: r.item.name, lot: l[0], expiry: l[1], qty: l[2], cost: l[3] })); return r.item; };
  const p = C.addItem({ barcode: '6229997950011', name: 'صنف عشري R69', price: 28, pack: 'علبة' }).item; U.setPackaging(p, { stripsPerBox: 2, unitsPerStrip: 10 });
  const k = S.keyOf(p), ex = day(900); S.addLot({ key: k, name: p.name, lot: 'F1', expiry: ex, qty: 20, cost: 10 }); S.adjustFraction({ key: k, lot: 'F1', expiry: ex, qty: -0.5, cost: 10 }, 'FIX-R69/f0');
  mk({ barcode: '6229997960011', name: '[اختبار مالك] سيتامول R69', price: 19, pack: 'علبة' }, [['T1', day(300), 7, 5]]);
  mk({ barcode: '6229997970011', name: 'فحص 1218', price: 12, pack: 'علبة' }, [['T2', day(300), 4, 5]]);
  mk({ barcode: '6229997980011', name: 'سيتامول حقيقي R69', price: 22, pack: 'علبة' }, [['S1', day(400), 6, 11]]);
  mk({ barcode: '6229997990011', name: 'صنف باركودين R69', price: 31, pack: 'علبة' }, [['B1', day(500), 5, 14]]);
  mk({ barcode: '6229998000011', name: 'صنف ثاني R69', price: 41, pack: 'علبة' }, [['C1', day(500), 5, 20]]);
  window.dispatchEvent(new CustomEvent('nova-catalog'));
});
await sleep(800);
const kpiTxt = () => ev(`const k=document.getElementById('nxK'); return k?k.innerText.replace(/\\s+/g,' '):''`);
const nmT = () => ev(`return (window.__nxFL||[]).filter(p=>/اختبار|فحص/.test(p.name)).map(p=>p.name)`);
const sumV = () => ev(`return window.novaStockValue.sum(window.__nxSL)`);
const setCols = async keys => { await page.locator('#nxColsBtn').click(); await sleep(400); for (const k of keys) await page.locator('#nxColsMenu [data-xcol="' + k + '"]').check(); await sleep(250); await page.locator('#nxColsBtn').click(); await sleep(500); };
await goStock('هاني'); await sleep(1500);
if (run(1)) { /* ---- 1 + 2 + 3: explicit test flag, one value source, columns not clipped ---- */
  await home();
  const t0 = await nmT(); atk(0, 'default list holds NO test item (flag, not name)', t0.length === 0, JSON.stringify(t0));
  await typeQ('سيتامول'); const t1 = await nmT(); const n1 = await listN();
  atk(0, 'search «سيتامول» returns the real item and no test item', t1.length === 0 && n1 >= 1, JSON.stringify([n1, t1])); await shotN('1-search-hidden');
  await typeQ('');
  const flagged = await ev(`return (window.NOVA_DEMO.products||[]).filter(p=>p.isTest===true).map(p=>p.name)`);
  atk(0, 'test items carry an explicit isTest flag', flagged.length >= 2, JSON.stringify(flagged));
  const kOff = await kpiTxt(), sOff = await sumV();
  await page.locator('#nxShowTest').click(); await sleep(900);
  const t2 = await nmT(); atk(0, 'switch ON shows them all', t2.length >= 3, JSON.stringify(t2)); await shotN('1-tests-shown');
  const sOn = await sumV(), kOn = await kpiTxt();
  atk(1, 'value is the SAME with the test switch off and on (tests always out)', sOff === sOn, sOff + ' vs ' + sOn);
  const shown = +(/قيمة المخزون بسعر البيع\s*([\d,]+(?:\.\d+)?)/.exec(kOn) || [0, 'NaN'])[1].replace(/,/g, '');
  atk(1, 'displayed total equals the sum of the displayed rows to the piastre', Math.abs(shown - sOn) < 0.005, shown + ' vs ' + sOn);
  atk(1, 'known / unknown counts sit beside the value', /معروف/.test(kOn) && /غير معروف/.test(kOn), kOn.slice(0, 260));
  M('kpi', kOn);
  await page.locator('#nxShowTest').click(); await sleep(900);
  const arch = await ev(`const b=document.getElementById('nxArchTest'); return b?[b.hidden,b.textContent.trim()]:null`); atk(0, 'archive-tests button exists (needs the owner approval to run)', !!arch, JSON.stringify(arch));
  /* item 3: columns complete with every optional column on */
  await setCols(['sup', 'cat', 'shelf', 'min', 'last']); await typeQ('عشري R69'); await sleep(1500);
  const row = await ev(`const r=document.querySelector('#novaRows tr'); return [...r.children].map(c=>[c.className.replace(/nova-|pc-/g,''), c.innerText.replace(/\\s+/g,' '), Math.round(c.getBoundingClientRect().width), c.scrollWidth>c.clientWidth+1])`);
  M('row cells', row);
  atk(2, 'row «صنف عشري»: no cell clipped (scrollWidth ≤ clientWidth)', !row.some(c => c[3]), JSON.stringify(row.filter(c => c[3])));
  atk(2, 'balance 19.5 reads «19 علبة + 1 شريط» in full', /19\s*علبة\s*\+\s*1\s*شريط/.test(row.map(c => c[1]).join(' ')), row.map(c => c[1]).join(' | ').slice(0, 300));
  await shotN('3-cols');
  await typeQ('');
  const clip = await ev(`let n=0,bad=[]; document.querySelectorAll('#novaRows tr').forEach((r,i)=>{ if(i>40) return; [...r.children].forEach(c=>{ if(c.scrollWidth>c.clientWidth+1){ n++; if(bad.length<6) bad.push([c.className.replace(/nova-|pc-/g,''), c.innerText.replace(/\\s+/g,' ').slice(0,30), c.scrollWidth, c.clientWidth]); } }); }); return [n,bad]`);
  atk(2, 'first 40 rows: no clipped cell with all optional columns on', clip[0] === 0, JSON.stringify(clip));
  const heads = await ev(`return [...document.querySelectorAll('.nova-tbl thead th, table thead th')].map(c=>[c.innerText.replace(/\\s+/g,' ').slice(0,14), Math.round(c.getBoundingClientRect().width), c.scrollWidth>c.clientWidth+1])`);
  atk(2, 'no header clipped', !heads.some(h => h[2]), JSON.stringify(heads.filter(h => h[2])));
  const tbl = await ev(`const t=document.querySelector('.nova-tbl-scroll'); return t?[t.scrollWidth,t.clientWidth]:null`); atk(2, 'table does not scroll sideways', !tbl || tbl[0] <= tbl[1] + 1, JSON.stringify(tbl));
  await page.locator('#nxColsBtn').click(); await sleep(300); for (const k of ['sup', 'cat', 'shelf', 'min', 'last']) await page.locator('#nxColsMenu [data-xcol="' + k + '"]').uncheck(); await page.locator('#nxColsBtn').click(); await sleep(400);
}
if (run(2)) { /* ---- 4 + 7: extra barcode (add / edit / search / duplicate) + edit dialog category and shelf separate ---- */
  await home();
  const AL1 = '6229998100028', MAIN1 = '6229998100011';
  await page.locator('#novaAddProductBtn').click(); await sleep(900); if (await dlgUpA()) await approve('هاني');
  const hasF = await ev(`return ['novaNpName','novaNpBarcode','novaNpCat','nxNpShelf','nxNpAlt'].map(i=>document.querySelectorAll('#'+i).length===1)`);
  atk(3, 'add dialog has separate category, shelf and extra-barcode fields', hasF.every(Boolean), JSON.stringify(hasF)); await shotN('4-add-dialog');
  const labs = await ev(`return ['novaNpCat','nxNpShelf','nxNpAlt'].map(i=>{const l=document.querySelector('label[for='+i+']'); return l?l.textContent.trim():null})`); M('add labels', labs);
  await page.locator('#novaNpName').fill('صنف بباركود إضافي R69'); await page.locator('#novaNpBarcode').fill(MAIN1); await page.locator('#novaNpPrice').fill('15'); await page.locator('#novaNpCat').fill('مسكنات'); await page.locator('#nxNpShelf').fill('A3'); await page.locator('#nxNpAlt').fill(AL1); await page.locator('#nxNpWhy').fill('إضافة صنف اختبار R69');
  await page.locator('#novaNpOk').click(); await sleep(1500);
  M('add err', await ev(`const e=document.getElementById('novaNpErr'); return [e?e.textContent.trim():null, !!document.getElementById('novaNpName'), (document.getElementById('nxNpWhy')||{}).value]`));
  const made = await ev(`const p=(window.NOVA_DEMO.products||[]).find(x=>x.barcode===arg); return p?{name:p.name,cat:p.category||'',shelf:window.novaItemLimits.shelfOf(window.novaStock.keyOf(p)),alt:JSON.stringify(window.novaAltBarcodes.lookup('6229998100028')||null)}:null`, MAIN1);
  M('created', made);
  atk(3, 'add saves category, shelf and the extra barcode separately', !!made && made.cat === 'مسكنات' && made.shelf === 'A3' && made.alt !== 'null', JSON.stringify(made));
  await typeQ(AL1); const nA = await listN(), nmA = await names(); atk(3, 'search by the EXTRA barcode reaches the item', nA >= 1 && nmA.some(n => /باركود إضافي R69/.test(n)), JSON.stringify([nA, nmA]));
  await typeQ(MAIN1); const nB = await listN(); atk(3, 'search by the main barcode still reaches it', nB >= 1, String(nB));
  await typeQ('');
  /* duplicate extra barcode on another item warns and blocks */
  await page.locator('#novaAddProductBtn').click(); await sleep(900); if (await dlgUpA()) await approve('هاني');
  await page.locator('#novaNpName').fill('صنف مكرر R69'); await page.locator('#novaNpBarcode').fill('6229998200011'); await page.locator('#novaNpPrice').fill('9'); await page.locator('#nxNpAlt').fill(AL1); await page.locator('#nxNpWhy').fill('إضافة مكررة R69');
  await page.locator('#novaNpOk').click(); await sleep(1100);
  const errT = await ev(`const e=document.getElementById('novaNpErr'); return e?e.textContent.trim():null`);
  const dup = await ev(`return !!(window.NOVA_DEMO.products||[]).find(x=>x.barcode==='6229998200011')`);
  atk(3, 'an extra barcode owned by another item warns and the item is NOT created', !!errT && /باركود/.test(errT) && !dup, JSON.stringify([errT, dup])); await shotN('4-dup-warn');
  await page.keyboard.press('Escape'); await sleep(500); if (await ev('return !!document.getElementById("novaNpName")')) { const c = page.locator('#novaNpName').locator('xpath=ancestor::*[@role="dialog" or contains(@class,"modal")][1]').locator('button', { hasText: /إلغاء|إغلاق/ }).first(); await c.click({ timeout: 2000 }).catch(() => {}); await sleep(400); }
  /* edit dialog: category and shelf separate, extra barcode editable */
  await typeQ('باركودين R69'); await openItem('باركودين R69'); await iconEdit();
  const ef = await ev(`return ['nova-ic-edit-cat','nova-ic-edit-shelf','nova-ic-edit-alt'].map(i=>{const e=document.getElementById(i); const l=document.querySelector('label[for='+i+']'); return [!!e, l?l.textContent.trim():null]})`);
  atk(6, 'edit dialog: category and shelf are two separate fields (+ extra barcode)', ef.every(x => x[0]), JSON.stringify(ef)); await shotN('7-edit');
  await page.locator('#nova-ic-edit-cat').fill('فيتامينات'); await page.locator('#nova-ic-edit-shelf').fill('B7'); await page.locator('#nova-ic-edit-alt').fill('6229998300017');
  await page.locator('#nova-ic-edit-submit').click(); await sleep(800); if (await page.locator('#nxWhyIn').isVisible().catch(() => false)) await why('تصحيح بيانات الاختبار');
  await sleep(600); await handleAp('تصحيح بيانات الاختبار');
  const ed = await ev(`const p=(window.NOVA_DEMO.products||[]).find(x=>x.barcode==='6229997990011'); const k=window.novaStock.keyOf(p); return {cat:p.category||'',shelf:window.novaItemLimits.shelfOf(k),alt:JSON.stringify(window.novaAltBarcodes.lookup('6229998300017')||null)}`);
  M('after edit', ed);
  atk(6, 'edit saves category and shelf separately, plus the extra barcode', ed.cat === 'فيتامينات' && ed.shelf === 'B7' && ed.alt !== 'null', JSON.stringify(ed));
  await closeWin(); await typeQ('6229998300017'); const nE = await listN(); atk(3, 'search by the barcode added in EDIT reaches the item', nE >= 1, String(nE)); await typeQ('');
}
if (run(3)) { /* ---- 5: purchase order truth ---- */
  await page.route(/\/purchases(\?.*)?$/, r => r.fulfill({ status: 200, contentType: 'text/html', body: readFileSync('purchases.html', 'utf8') }));
  await ev(`const L=window.novaItemLimits, S=window.novaStock; const f=n=>(window.NOVA_DEMO.products||[]).find(p=>p.name===n); const a=f('صنف وحيد R68'), b=f('صنف استلام R68'); L.set(S.keyOf(a),{min:10}); L.set(S.keyOf(b),{min:6}); window.dispatchEvent(new CustomEvent('nova-catalog')); return 1`);
  await ensureStock(); await typeQ('R68'); await ev('localStorage.removeItem("novaPurchaseDraftsV1"); localStorage.removeItem("novaPurchaseDraftV1"); localStorage.removeItem("nova.purchase.orders"); return 1');
  await typeQ('');
  await page.locator('#nxMkOrder').click(); await sleep(1500); await approve('هاني'); await sleep(2500);
  const fr = page.frames().find(f => f !== page.mainFrame() && /purchases/.test(f.url()) && !/embed=receiving/.test(f.url())) || page.frames().find(f => /purchases/.test(f.url()) && !/embed=receiving/.test(f.url()));
  atk(4, 'the purchases frame opened from the shortage button', !!fr);
  await fr.waitForSelector('#prepareOrderBtn', { state: 'visible', timeout: 20000 }).catch(() => {});
  await fr.locator('#prepareOrderBtn').click(); await sleep(1200); await fr.locator('#closeLocalDraftOk').click().catch(() => {}); await sleep(500);
  const txt = await fr.evaluate(() => document.body.innerText.replace(/\s+/g, ' '));
  M('purchases text', txt.slice(0, 1400));
  atk(4, 'the formula (الاقتراح = المستهدف − الرصيد · الحد الأدنى · المبيعات) is shown under the item', /الاقتراح/.test(txt) && /الحد الأدنى/.test(txt) && /مبيعات/.test(txt), txt.slice(0, 400));
  atk(4, 'an item with no known purchase cost says «تكلفة غير معروفة» (never the selling price)', /تكلفة غير معروفة/.test(txt), '');
  const dr = await ev('const d=JSON.parse(localStorage.getItem("novaPurchaseDraftsV1")||"[]"); const o=JSON.parse(localStorage.getItem("nova.purchase.orders")||"[]"); return {drafts:d.length, orders:o.length, lines:o.flatMap(x=>x.lines.map(l=>[l.name||l.code,l.qty,l.cost]))}'); M('drafts', dr);
  const lineA = dr.lines.find(l => /وحيد R68/.test(l[0])), lineB = dr.lines.find(l => /استلام R68/.test(l[0]));
  atk(4, 'zero sales never suggests above the minimum (وحيد: min 10, balance 5 → ≤5; استلام: min 6, balance 0 → ≤6)', (!lineA || lineA[1] <= 5) && (!lineB || lineB[1] <= 6) && (lineA || lineB), JSON.stringify([lineA, lineB]));
  atk(4, 'an unknown-cost line never carries the selling price (40) as its cost', !lineB || lineB[2] !== 40, JSON.stringify(lineB));
  await shotN('5-po');
  /* identical drafts → one */
  await ev(`const mk=i=>({id:'PO-'+i,supplier:'مورد R69',state:'draft',createdAt:new Date().toISOString(),lines:[{code:'سيتامول',name:'سيتامول 500',qty:3,cost:0,received:0}],grns:[],history:[{at:new Date().toISOString(),state:'draft',by:null}]}); localStorage.setItem('nova.purchase.orders', JSON.stringify([mk(11),mk(12),mk(13)])); return 1`);
  await fr.locator('#closeLocalDraftOk').click().catch(() => {}); await sleep(300); await fr.locator('#tileDraftsBtn').click().catch(() => {}); await sleep(500); await fr.locator('#openPo').click(); await sleep(1200);
  const po = await fr.evaluate(() => ({ cards: [...document.querySelectorAll('#poList [data-po]')].map(e => e.getAttribute('data-po') + ':' + e.getAttribute('data-state')), hint: (document.querySelector('#poList [data-po-dups]') || { innerText: '' }).innerText, list: document.getElementById('poList').innerText.replace(/\s+/g, ' ').slice(0, 400) }));
  M('po list', po);
  atk(4, 'three identical drafts show as ONE draft + one line saying the copies were cancelled as duplicates', po.cards.filter(c => /:draft/.test(c)).length === 1 && /مكررة/.test(po.hint), JSON.stringify(po));
  atk(4, 'a line with no cost reads «تكلفة غير معروفة» in the order list', /تكلفة غير معروفة/.test(po.list), po.list);
  await shotN('5-po-list'); await fr.locator('#closePo').click().catch(() => {}); await page.evaluate(() => { location.hash = '#products'; }); await sleep(1500);
}
if (run(4)) { /* ---- 6: log amounts or the reason; 8: count entry aligned ---- */
  await ensureStock(); await typeQ('');
  await ev(`const K=window.__nxK; K.ev("adj",{item:"سيتامول حقيقي R69",key:"k1",chg:"+2",why:"جرد"}); K.ev("iedit",{item:"صنف عشري R69",key:"k2",chg:"السعر 28 ← 30"}); K.ev("count",{item:"جرد R69",chg:"3 أصناف"}); K.ev("recv",{item:"استلام INV-R69",chg:"2 بند",amount:30,scope:"products"}); return 1`);
  await menuOpen(); await page.locator('#nxMgLog').click(); await sleep(1300); await approve('هاني'); await sleep(1300);
  const rows = await ev('return [...document.querySelectorAll("#nxActLog tbody tr")].slice(0,30).map(r=>{const c=[...r.children]; return [c[2]&&c[2].innerText.trim(), c[c.length-1].innerText.replace(/\\s+/g," ").trim()]})');
  M('log rows (kind, amount cell)', rows.slice(0, 8));
  const bare = rows.filter(r => /^[—-]$/.test(r[1]));
  atk(5, 'no log row shows a bare dash: each shows its amount or «لا مبلغ: السبب»', rows.length > 0 && bare.length === 0, JSON.stringify(bare.slice(0, 5)));
  const noAm = rows.filter(r => /لا مبلغ/.test(r[1])); atk(5, 'rows with no money say why (لا مبلغ: …)', noAm.length >= 2, JSON.stringify(noAm.slice(0, 3)));
  await shotN('6-log'); await page.keyboard.press('Escape'); await sleep(500);
  /* 8: count entry */
  await openTool('novaStockCount'); await page.locator('#novaStockCount button', { hasText: 'ابدأ جرد جديد' }).first().click(); await sleep(1300); if (await dlgUpA()) await approve('هاني');
  const inp = page.locator('input[placeholder*="اكتب اسم"]:visible').first(); await inp.click(); await page.keyboard.type('ميدول', { delay: 30 }); await sleep(600); await page.keyboard.press('Enter'); await sleep(1500);
  const g = await ev(`const c=document.querySelector('.nsc-prod-card'); if(!c) return null; const rs=[...c.querySelectorAll('.nsc-lot-row')]; const box=e=>{const b=e.getBoundingClientRect(); return [Math.round(b.left),Math.round(b.right)]}; const tx=e=>{const r=document.createRange(); r.selectNodeContents(e); const b=r.getBoundingClientRect(); return [Math.round(b.left),Math.round(b.right)]}; const h=rs[0].children, w=rs[1].children; return {hLot:tx(h[0]),rLot:tx(w[0]),hExp:tx(h[1]),rExp:tx(w[1]),hCnt:tx(h[2]),inp:box(c.querySelector('input')),rowCnt:box(w[2])}`);
  M('count geometry', g);
  atk(7, 'lot value sits under its heading (right edges within 3px)', !!g && Math.abs(g.hLot[1] - g.rLot[1]) <= 3, JSON.stringify(g));
  atk(7, 'expiry value sits under its heading (right edges within 3px)', !!g && Math.abs(g.hExp[1] - g.rExp[1]) <= 3, JSON.stringify(g));
  atk(7, 'expiry is beside the count field (gap ≤ 140px) and the count heading is above the field', !!g && g.rExp[0] - g.inp[1] <= 140 && g.hCnt[0] >= g.inp[0] - 2 && g.hCnt[1] <= g.inp[1] + 2, JSON.stringify(g));
  await shotN('8-count'); await page.getByRole('button', { name: 'حفظ ومتابعة بعدين' }).first().click({ timeout: 4000 }).catch(() => {}); await sleep(800); await page.getByRole('button', { name: /رجوع/ }).first().click({ timeout: 4000 }).catch(() => {}); await sleep(1000); await ensureStock();
}
if (run(5)) { /* ---- 10 expiry button, 13 filters from all data, 14 merge price conflict, 15 import completion ---- */
  await home();
  await page.locator('#nxExpAct').click(); await sleep(1000); if (await dlgUpA()) { await approve('هاني'); await sleep(900); }
  const g0 = await ev(`const b=document.getElementById('nxxgo2'); const rows=[...document.querySelectorAll('[data-nx610-x]')]; return {dis:b?b.disabled:null, rows:rows.length, checked:rows.filter(x=>x.checked).length}`); M('expiry dialog', g0);
  for (const cb of await page.locator('[data-nx610-x]:checked').all()) await cb.click();
  await sleep(300); const g1 = await ev(`return document.getElementById('nxxgo2').disabled`); atk(9, '«نفّذ على المحدد» is disabled while no lot is selected', g1 === true, String(g1)); await shotN('10-expiry-off');
  const first = page.locator('[data-nx610-x]').first(); await first.click(); await sleep(300);
  const q0 = page.locator('[data-nx610-q]').first(); await q0.fill('0'); await sleep(300); const g2 = await ev(`return document.getElementById('nxxgo2').disabled`); atk(9, 'disabled again with quantity 0', g2 === true, String(g2));
  await q0.fill('1'); await sleep(300); const g3 = await ev(`return [document.getElementById('nxxgo2').disabled, document.getElementById('nxxa').value]`);
  if (g3[1] === 'ret') { const supOk = await ev(`return (document.getElementById('nxxsup')||{}).value||''`); if (!supOk) { await page.locator('#nxxsup').fill('مورد R69'); await sleep(300); } }
  const g4 = await ev(`return document.getElementById('nxxgo2').disabled`); atk(9, 'enabled with a valid lot + quantity (+ the action field)', g4 === false, String(g4)); await shotN('10-expiry-on');
  await page.locator('[data-nx610-close]').first().click().catch(() => {}); await sleep(500); await page.keyboard.press('Escape'); await sleep(400);
  /* 13: filters list all values with counters + «غير مصنف» */
  await ev(`const C=window.novaCatalogApi; C.addItem({barcode:'6229998400011',name:'صنف بلا تصنيف R69',price:5,pack:'علبة'}); C.addItem({barcode:'6229998400028',name:'صنف مصنف R69',price:6,pack:'علبة',category:'تصنيف-R69'}); window.dispatchEvent(new CustomEvent('nova-catalog')); return 1`); await sleep(1200); await typeQ(''); await sleep(1200);
  const fo = await ev(`return [...document.querySelectorAll('.inv-sel')].map(b=>({lab:(b.querySelector('span')||{}).textContent,vis:b.getClientRects().length>0,opts:[...b.querySelectorAll('option')].map(o=>o.textContent.trim()).slice(0,200)}))`);
  M('filters', fo.map(f => [f.lab, f.vis, f.opts.length, f.opts.slice(0, 3), f.opts.slice(-2)]));
  const cat = fo.find(f => /التصنيف/.test(f.lab || '')), sup = fo.find(f => /المورد/.test(f.lab || ''));
  atk(12, 'category filter lists values with counters and a «غير مصنف (N)» option', !!cat && cat.opts.length >= 3 && cat.opts.every(o => /\(\d/.test(o)) && cat.opts.some(o => /غير مصنف \(/.test(o)) && cat.opts.some(o => /تصنيف-R69 \(1\)/.test(o)), JSON.stringify(cat && cat.opts.slice(0, 8)));
  atk(12, 'supplier filter lists «غير معروف (N)» with a counter', !!sup && sup.opts.some(o => /غير معروف \(\d/.test(o)), JSON.stringify(sup && sup.opts.slice(-3)));
  if (cat && cat.vis) { await page.locator('.inv-sel select').first().selectOption({ label: cat.opts.find(o => /غير مصنف/.test(o)) }); await sleep(1100); const n = await listN(); const exp = +(cat.opts.find(o => /غير مصنف/.test(o)).match(/\(([\d,]+)\)/) || [0, 0])[1].replace(/,/g, ''); atk(12, 'picking «غير مصنف» lists exactly that counter', n === exp, n + ' vs ' + exp); await shotN('13-uncat'); await page.locator('.inv-sel select').first().selectOption({ index: 0 }); await sleep(800); }
  else atk(12, 'the category filter is visible', false, JSON.stringify(fo.map(f => [f.lab, f.vis])));
  /* 14: merge price conflict */
  await ev(`const C=window.novaCatalogApi; C.addItem({barcode:'6229998500011',name:'دواء مكرر R69',price:10,pack:'علبة'}); C.addItem({barcode:'6229998500028',name:'دواء مكرر R69',price:100,pack:'علبة'}); window.dispatchEvent(new CustomEvent('nova-catalog')); return 1`); await sleep(1500);
  await home(); await page.locator('#nxDupBadge').click(); await sleep(1100); if (await dlgUpA()) { await approve('هاني'); await sleep(900); }
  const dg = await ev(`const g=[...document.querySelectorAll('#nx610M .nx-g[data-g]')].find(x=>/دواء مكرر R69/.test(x.innerText)); if(!g) return null; const b=g.querySelector('[data-nx610-merge]'); return {pc:g.getAttribute('data-nx-pc'), dis:b.disabled, warn:!!g.querySelector('[data-nx-pw]'), txt:(g.querySelector('[data-nx-pw]')||{innerText:''}).innerText.slice(0,120), big:!!g.querySelector('[data-nx-big]')}`);
  M('dup group', dg); await shotN('14-merge');
  atk(13, 'a group with different prices shows a price warning and the merge button is disabled', !!dg && dg.warn && dg.dis === true, JSON.stringify(dg));
  if (dg) {
    const grp = page.locator('#nx610M .nx-g[data-g]', { hasText: 'دواء مكرر R69' }).first();
    await grp.locator('input[name^=nxdpp]').first().check(); await sleep(300);
    const d1 = await ev(`const g=[...document.querySelectorAll('#nx610M .nx-g[data-g]')].find(x=>/دواء مكرر R69/.test(x.innerText)); return g.querySelector('[data-nx610-merge]').disabled`);
    atk(13, 'a big price gap stays blocked after choosing a price until the gap is explicitly confirmed', d1 === true, String(d1));
    await grp.locator('[data-nx-big]').check(); await sleep(300);
    const d2 = await ev(`const g=[...document.querySelectorAll('#nx610M .nx-g[data-g]')].find(x=>/دواء مكرر R69/.test(x.innerText)); return g.querySelector('[data-nx610-merge]').disabled`);
    atk(13, 'after choosing the price and confirming the gap the merge is enabled', d2 === false, String(d2)); await shotN('14-merge-ok');
  }
  await page.keyboard.press('Escape'); await sleep(400); await page.locator('[data-nx610-close]').first().click({ timeout: 1500 }).catch(() => {}); await sleep(400);
  /* 15: import completion list */
  await home(); await menuOpen(); await page.locator('#novaImportProductsBtn').click(); await sleep(900);
  await page.locator('#nxitxt').fill('999121900001,صنف مستورد R69,12.5\n999121900002,صنف مستورد ثاني R69,8'); await sleep(900);
  await page.locator('#nxigo').click(); await sleep(1200); await approve('هاني'); await sleep(2200);
  await handleAp('استيراد R69'); await sleep(900);
  const todo = await ev(`return {key:JSON.parse(localStorage.getItem('nova-rx-import-todo')||'[]').length, chip:(document.querySelector('#nxX [data-xq="todo"] [data-xn]')||{}).textContent, active:!!document.querySelector('#nxX [data-xq="todo"].on, #nxX [data-xq="todo"][aria-pressed="true"]')}`); M('todo', todo);
  atk(14, 'after an import the «استكمال المستورد» list exists with a counter', todo.key >= 2 && +String(todo.chip || '0').replace(/\D/g, '') >= 2, JSON.stringify(todo));
  await shotN('15-todo'); await home();
}
if (run(6)) { /* ---- 9 labels (size order, single copies field, real preview), 11 one stock approval for all doors + countdown + renewal, 12 receiving names ---- */
  await home(); await menuOpen(); await page.locator('[data-inv-tool="novaItemLimits"]').click(); await sleep(1300); await approve('هاني'); await sleep(1800);
  await ev(`window.novaTools.open('novaShelfLabels'); return 1`); await sleep(1500);
  const dg = await ev(`return [...document.querySelectorAll('#novaShelfLabels .nsl-size-btn')].map(b=>{const tn=[...b.childNodes].find(n=>n.nodeType===3&&/[٠-٩0-9]/.test(n.textContent)); if(!tn) return [b.innerText.trim(),null]; const t=tn.textContent; const m=t.match(/[٠-٩0-9]+/g)||[]; const pos=s=>{const i=t.indexOf(s); const r=document.createRange(); r.setStart(tn,i); r.setEnd(tn,i+1); return Math.round(r.getBoundingClientRect().left)}; return [b.innerText.trim().replace(/\\s+/g,' ').slice(0,30), m.length>1?[pos(m[0][0]),pos(m[1][0]),m[0],m[1]]:null]})`);
  M('size digits (first number x, second number x)', dg);
  atk(8, 'every label size reads left-to-right as written (first number left of the second: ٥٠×٣٠, ٣٨×٢٥, ٣×٨)', dg.length >= 3 && dg.every(x => x[1] && x[1][0] < x[1][1]), JSON.stringify(dg));
  await page.locator('#novaShelfLabels .nsl-search-wrap input').click(); await page.keyboard.type('بانادول', { delay: 40 }); await sleep(900);
  await page.locator('#novaShelfLabels .nsl-result-btn').first().click(); await sleep(400);
  await page.locator('#novaShelfLabels .nsl-form button').click(); await sleep(1100);
  const cp = await ev(`const c=document.getElementById('novaShelfLabels'); return {copies:[...c.querySelectorAll('input,label')].filter(x=>/نسخ|copies/i.test((x.innerText||x.placeholder||x.getAttribute('aria-label')||''))).map(x=>[x.tagName,x.id,(x.innerText||x.placeholder||'').trim().slice(0,30)]), prev:!!c.querySelector('#nslPrev iframe'), pr: c.querySelector('#nslPrev iframe')?[c.querySelector('#nslPrev iframe').getBoundingClientRect().width|0,c.querySelector('#nslPrev iframe').getBoundingClientRect().height|0]:null, bg:getComputedStyle(c.querySelector('.nsl-search-wrap input')).backgroundColor}`); M('labels card', cp);
  const cpN = await ev(`const c=document.getElementById('novaShelfLabels'); return {inputs:c.querySelectorAll('#nslCopiesInput').length, labels:[...c.querySelectorAll('label,span,legend')].filter(x=>/نسخ/.test(x.textContent)&&!x.querySelector('label')).length}`);
  atk(8, 'ONE copies field only (no «نسخ» + «عدد النسخ» pair)', cpN.inputs === 1 && cpN.labels === 1, JSON.stringify(cpN));
  atk(8, 'a real label preview shows before printing', cp.prev && cp.pr && cp.pr[0] > 80 && cp.pr[1] > 40, JSON.stringify(cp.pr));
  atk(8, 'the labels search bar is light like the system (not black)', /rgb\(2[0-5]\d, 2[0-5]\d, 2[0-5]\d\)/.test(cp.bg) || /255/.test(cp.bg), cp.bg);
  await ev(`document.getElementById('novaShelfLabels').scrollIntoView(); return 1`); await sleep(500); await shotN('9-labels');
  /* 11: one stock approval for every stock door */
  await ev('window.__nxK.lock(); return 1'); await sleep(500); await cancelA(); await toSale();
  await clickDoor('products'); await approve('هاني'); await sleep(900);
  const sc1 = await scopes(); M('scopes after ONE approval', Object.keys(sc1));
  atk(10, 'one stock approval opens stock, receiving, purchase orders and tools together', (await ev(`return ['products','receiving','purch','tools'].map(k=>!!window.__nxK.scGet(k))`)).every(Boolean), JSON.stringify(await ev(`return ['products','receiving','purch','tools'].map(k=>[k,!!window.__nxK.scGet(k)])`)));
  await ensureStock(); await sleep(500);
  const cd = await ev(`const e=document.querySelector('#nxAp [data-nx-left]'); return e?e.textContent.trim():null`); atk(10, 'a visible countdown sits in the approval pill', !!cd && /^\d+:\d\d$/.test(cd), String(cd));
  await menuOpen(); await page.locator('[data-inv-tool="novaStockCount"]').click(); await sleep(1300); const askedTool = await dlgUpA(); atk(10, 'opening a stock tool does NOT ask again', !askedTool, String(askedTool)); await page.locator('#novaStockCount').waitFor({ timeout: 4000 }).catch(() => {}); await page.keyboard.press('Escape'); await sleep(300);
  await page.route(/\/purchases(\?.*)?$/, r => r.fulfill({ status: 200, contentType: 'text/html', body: readFileSync('purchases.html', 'utf8') }));
  await ensureStock(); await page.getByText('استلام طلبية').first().click(); await sleep(1800); const askedR = await dlgUpA(); atk(10, 'opening receiving does NOT ask again', !askedR, String(askedR)); await sleep(1500);
  const fr = page.frames().find(f => /embed=receiving/.test(f.url())); atk(11, 'the receiving frame opened', !!fr);
  await fr.waitForSelector('#rcvScan', { timeout: 15000 }).catch(() => {});
  const nm = await fr.evaluate(() => { const vis = e => { const r = e.getBoundingClientRect(); if (r.width < 1 || r.height < 1 || getComputedStyle(e).visibility === 'hidden') return false; const x = document.elementFromPoint(Math.min(innerWidth - 1, Math.max(0, r.left + r.width / 2)), Math.min(innerHeight - 1, Math.max(0, r.top + r.height / 2))); return !!x && (x === e || e.contains(x) || x.contains(e)); }; const bad = []; document.querySelectorAll('button,a[role=button],input,select').forEach(e => { if (!vis(e) || e.type === 'hidden') return; const l = e.labels && e.labels[0] ? e.labels[0].innerText : ''; const n = (e.getAttribute('aria-label') || '') + (e.getAttribute('title') || '') + (e.innerText || '') + (e.placeholder || '') + l; if (!n.trim()) bad.push((e.id || e.className || e.tagName).toString().slice(0, 40)); }); const lab = document.querySelector('.rcv-scan-l'); return { bad, lab: lab ? lab.innerText.trim() : null, labVis: lab ? lab.getClientRects().length > 0 : false }; });
  M('receiving names', nm); await shotN('12-receiving');
  atk(11, 'the receiving search has a visible Arabic title', nm.labVis && /ابحث/.test(nm.lab || ''), JSON.stringify(nm));
  atk(11, 'every visible control on the receiving screen has an accessible name', nm.bad.length === 0, JSON.stringify(nm.bad));
  await ev('try { window.novaPurShell && window.novaPurShell.close(); } catch (e) {} return 1'); await sleep(900); await ensureStock(); await sleep(500);
  /* countdown near the end → «جدّد» renews in place without losing work */
  await typeQ('بانادول'); await ev(`const o=window.__nxK.scGet('products'); o.exp=Date.now()+90000; window.__nxK.scSet&&0; return 1`); await sleep(1500);
  const rn = await page.locator('#nxApRenew').isVisible().catch(() => false); atk(10, 'under 2 minutes left a «جدّد» button appears in the pill', rn, String(rn)); await shotN('11-renew');
  if (rn) { await page.locator('#nxApRenew').click(); await sleep(900); await approve('هاني'); await sleep(900);
    const left = await ev(`return window.__nxK.sess().left`); const q = await ev(`return document.getElementById('novaFilter').value`);
    atk(10, 'renewing in place restores the full window and keeps the typed search', left > 500000 && q === 'بانادول', left + ' / ' + q); }
  await typeQ('');
}
if (run(7)) { /* ---- 9: overlaps — «إدارة المخزون» chevron vs name, approval pill / card text ---- */
  await home(); await sleep(600);
  const mg = await ev(`const b=document.getElementById('nxMgBtn'); if(!b) return null; const kids=[...b.querySelectorAll('*')].filter(x=>!x.children.length&&x.getClientRects().length).map(x=>{const r=x.getBoundingClientRect(); return [x.tagName,r.left,r.right,r.top,r.bottom,(x.textContent||'').trim().slice(0,12)]}); const txt=document.createRange(); const tn=[...b.childNodes,...[...b.querySelectorAll('*')].flatMap(x=>[...x.childNodes])].find(n=>n.nodeType===3&&n.textContent.trim()); txt.selectNodeContents(tn.parentNode===b?b:tn.parentNode); const tr=txt.getBoundingClientRect(); const ch=[...b.querySelectorAll('svg,i,span')].filter(x=>!x.textContent.trim()||/[▾▼⌄]/.test(x.textContent)).map(x=>x.getBoundingClientRect()); const ov=ch.map(c=>Math.max(0,Math.min(tr.right,c.right)-Math.max(tr.left,c.left))); return {btn:Math.round(b.getBoundingClientRect().width), text:[Math.round(tr.left),Math.round(tr.right)], chev:ch.map(c=>[Math.round(c.left),Math.round(c.right)]), ov}`);
  M('menu button', mg); atk(8, '«إدارة المخزون»: the chevron does not cover the name (0px overlap)', !!mg && mg.ov.every(x => x < 0.5), JSON.stringify(mg));
  const railOv = async () => ev(`const r=document.querySelector('.inv-rail'); const rb=r.getBoundingClientRect(); const out=[...r.children].filter(x=>x.getClientRects().length&&x.getBoundingClientRect().width>0).map(x=>{const b=x.getBoundingClientRect(); return [x.id||x.className.toString().slice(0,16),Math.round(b.left),Math.round(b.right)]}).filter(k=>k[1]<-0.5||k[2]>innerWidth+0.5); return {sw:r.scrollWidth,cw:r.clientWidth,out}`);
  const ro0 = await railOv(); M('rail idle', ro0); atk(8, 'rail: nothing pushed past the screen edge (idle)', ro0.out.length === 0 && (W >= 1500 || ro0.sw <= ro0.cw + 1), JSON.stringify(ro0));
  await typeQ('سيتامول'); await sleep(900); const ro1 = await railOv(); M('rail search', ro1); atk(8, 'rail: nothing pushed past the screen edge (search active, result line visible)', ro1.out.length === 0 && (W >= 1500 || ro1.sw <= ro1.cw + 1), JSON.stringify(ro1)); await shotN('9-rail-search'); await typeQ('');
  const ap = await ev(`const p=document.getElementById('nxAp'); if(!p) return null; const l1=p.querySelector('.nx-l1'), l2=p.querySelector('.nx-l2'); if(!l1||!l2) return {noLines:true}; const a=l1.getBoundingClientRect(), b=l2.getBoundingClientRect(); const kids=[...p.children].map(x=>{const r=x.getBoundingClientRect(); return [Math.round(r.left),Math.round(r.right)]}); let ov=0; for(let i=1;i<kids.length;i++){ const o=Math.min(kids[i][1],kids[i-1][1])-Math.max(kids[i][0],kids[i-1][0]); if(o>0.5) ov+=o; } return {gap:Math.round((b.top-a.bottom)*10)/10, ov, w:Math.round(p.getBoundingClientRect().width), clipped:[...p.querySelectorAll('*')].filter(x=>x.scrollWidth>x.clientWidth+1&&getComputedStyle(x).overflow!=='visible').length}`);
  M('approval pill', ap); atk(8, 'approval pill: two text lines do not overlap and no element overlaps another', !!ap && !ap.noLines && ap.gap >= -0.5 && ap.ov === 0 && ap.clipped === 0, JSON.stringify(ap));
  await ev('window.__nxK.renew(); return 1'); await sleep(800);
  const cd = await ev(`const f=document.querySelector('#novaSaleApproval form'); if(!f) return null; const k=[...f.children].map(x=>{const b=x.getBoundingClientRect(); return [b.top,b.bottom]}); let ov=0; for(let i=1;i<k.length;i++) if(k[i][0]<k[i-1][1]-0.5) ov++; const ovf=[...f.querySelectorAll('*')].filter(x=>x.scrollWidth>x.clientWidth+1&&x.tagName!=='INPUT').length; return {ov,ovf,n:k.length,fits:f.scrollHeight<=f.clientHeight+1}`);
  M('approval card', cd); atk(8, 'approval card: no block overlaps another, nothing overflows, fits without scrolling', !!cd && cd.ov === 0 && cd.ovf === 0 && cd.fits, JSON.stringify(cd)); await shotN('9-approval-card');
  await cancelA();
}
if (run(8)) { /* ---- 4: extra barcode in IMPORT (5th column), duplicate warns ---- */
  await home();
  await ev(`const p=(window.NOVA_DEMO.products||[]).find(x=>x.name==='صنف ثاني R69'); window.novaAltBarcodes.add(String(p.id||p.barcode),'6229998600011'); return 1`);
  await menuOpen(); await page.locator('#novaImportProductsBtn').click(); await sleep(900);
  await page.locator('#nxitxt').fill('999121900003,صنف استيراد باركودين R69,9,5,999121900077\n999121900004,صنف استيراد مكرر R69,9,5,6229998600011'); await sleep(1000);
  const pv = await ev(`return document.getElementById('nxiprev').innerText.replace(/\\s+/g,' ').slice(0,500)`); M('import preview', pv); await shotN('4-import-preview');
  atk(3, 'import preview warns that the extra barcode belongs to another item and will not be saved', /مستخدم لصنف/.test(pv), pv);
  await page.locator('#nxigo').click(); await sleep(1200); await approve('هاني'); await sleep(2200); await handleAp('استيراد باركودين R69'); await sleep(900);
  await home(); await typeQ('999121900077'); const nI = await listN(), nmI = await names(); atk(3, 'search by the imported EXTRA barcode reaches the imported item', nI >= 1 && nmI.some(n => /استيراد باركودين R69/.test(n)), JSON.stringify([nI, nmI]));
  await typeQ('6229998600011'); const nJ = await names(); atk(3, 'the duplicate extra barcode still reaches only its original item', nJ.length === 1 && /ثاني R69/.test(nJ[0]), JSON.stringify(nJ)); await typeQ('');
}
console.log('console errors:', JSON.stringify(errors.slice(0, 3)));
const bad = A.flat().filter(x => !x).length; console.log(bad ? `FAIL ${bad}` : 'ALL PASS ' + A.flat().length); await browser.close(); process.exit(bad ? 1 : 0);
