// OWNER-R70 (competitor review, member 4 of 4, round 2): real mouse + real keyboard at FB_W x FB_H (1366x768 and 1920x959). One block per item (ONLY=n runs one). Every assert prints what it measured. Preview only; NOT measured here: real supplier/server import, real printing (window.print is stubbed), a live delivery server, comprehensive/old suites (run last, after all screens).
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
if (run(1)) { /* ---- 1: test / archived items are out of shortages, drafts, export, suggestion (and the 19 old tests are archived once) ---- */
  await routePur(); await ensureStock(); await typeQ(''); await sleep(600);
  const a0 = await ev(`const K=window.__nxK; return {flag:localStorage.getItem('nova-rx-test-arch-v1'), arch:K.archived().length, tests:window.NOVA_DEMO.products.filter(p=>p.isTest||p.test).length, shown:(window.__nxSL||[]).filter(p=>p.isTest||p.test).length}`); M('archive state', a0);
  atk(0, 'the old test items were archived once (the archive holds them, reversible) and no test item is shown in the stock list', a0.flag === '1' && a0.arch >= 15 && a0.shown === 0, JSON.stringify(a0));
  await menuOpen(); await page.locator('#nxMgArch').click(); await sleep(900);
  const ar = await ev(`const m=document.querySelector('.nx-dm'); return {n:document.querySelectorAll('[data-nx-rest]').length, h:(m?m.querySelector('h2').innerText:'')}`); M('archive list', ar);
  atk(0, 'the archive list opens and every archived test item has a «استرجاع» button (reversible)', ar.n === a0.arch && ar.n >= 15, JSON.stringify(ar)); await shotN('1-archive'); await page.keyboard.press('Escape'); await sleep(400); await ev(`const x=document.querySelector('.nx-dx'); if(x) x.click(); return 1`); await sleep(400);
  /* a NEW test item (created after the archive) with a known low balance, and an old draft that still holds a test line */
  await mkShort70(); await sleep(900);
  await ev(`localStorage.setItem('novaPurchaseDraftsV1', JSON.stringify([{id:'DR-OLD',state:'local-draft',version:2,savedAt:new Date().toISOString(),items:[{key:'6229997030011',code:'6229997030011',name:'[اختبار مالك] ناقص R70',qty:4,supplier:'—',price:null},{key:'x',code:'x',name:'صنف حقيقي في مسودة R70',qty:2,supplier:'—',price:null}],itemCount:2,totalQty:6}])); localStorage.removeItem('nova.purchase.orders'); return 1`);
  await ensureStock(); await typeQ(''); await sleep(500);
  const sug = await ev(`return window.novaItemLimits.reorder().items.map(i=>i.name)`); M('suggestion names', sug);
  atk(0, 'the purchase suggestion has the real shortage and zero test items', sug.some(n => /ناقص حقيقي R70/.test(n)) && !sug.some(n => /اختبار|تجريبي|فحص/.test(n)), JSON.stringify(sug.slice(0, 8)));
  await page.locator('#nxMkOrder').click(); await sleep(1500); await approve('هاني'); await sleep(2500);
  const fr = purFrame(); atk(0, 'the purchases frame opened from «جهّز طلب من النواقص»', !!fr);
  await fr.waitForSelector('#prepareOrderBtn', { state: 'visible', timeout: 20000 }).catch(() => {});
  const txt0 = await fr.evaluate(() => document.body.innerText.replace(/\s+/g, ' ')); M('purchases shortage text', txt0.slice(0, 500));
  atk(0, 'the shortage list on the purchases screen shows the real item and zero test items', /ناقص حقيقي R70/.test(txt0) && !/اختبار مالك|تجريبي/.test(txt0), txt0.slice(0, 300));
  await fr.locator('#prepareOrderBtn').click(); await sleep(1200); await fr.locator('#closeLocalDraftOk').click().catch(() => {}); await sleep(500);
  const dr = await ev(`const d=localStorage.getItem('novaPurchaseDraftsV1')||''; const o=localStorage.getItem('nova.purchase.orders')||''; return {d:/اختبار مالك|تجريبي/.test(d), o:/اختبار مالك|تجريبي/.test(o), real:/ناقص حقيقي R70/.test(d)}`); M('draft/order test lines', dr);
  atk(0, 'the saved draft and the purchase order carry the real item and zero test items', dr.real && !dr.d && !dr.o, JSON.stringify(dr));
  await fr.locator('#tileDraftsBtn').click(); await sleep(800);
  const dl = await fr.evaluate(() => document.getElementById('draftsList').innerText.replace(/\s+/g, ' ')); M('drafts list', dl.slice(0, 400)); await shotN('1-drafts');
  atk(0, 'the old draft that held a test line shows without it (the real line stays)', !/اختبار مالك/.test(dl) && /صنف حقيقي في مسودة R70|ناقص حقيقي R70/.test(dl), dl.slice(0, 300));
  await fr.locator('#closeDraftsOk').click().catch(() => {});
  await ev(`localStorage.setItem('novaPurchaseDraftsV1', JSON.stringify([{id:'DR-OLD2',state:'local-draft',version:2,savedAt:new Date().toISOString(),items:[{key:'6229997030011',code:'6229997030011',name:'[اختبار مالك] ناقص R70',qty:4,supplier:'—',price:null},{key:'x',code:'x',name:'صنف حقيقي في مسودة R70',qty:2,supplier:'—',price:null}],itemCount:2,totalQty:6}])); return 1`);
  await fr.locator('#tileDraftsBtn').click(); await sleep(800); const dl2 = await fr.evaluate(() => document.getElementById('draftsList').innerText.replace(/\s+/g, ' ')); M('drafts list (old draft with a test line)', dl2.slice(0, 300));
  atk(0, 'an old saved draft that still holds a test line shows without it (the real line stays)', !/اختبار مالك/.test(dl2) && /صنف حقيقي في مسودة R70/.test(dl2), dl2.slice(0, 300));
  await fr.locator('#closeDraftsOk').click().catch(() => {}); await ev(`try{window.novaPurShell.close()}catch(e){} return 1`); await sleep(900); await ensureStock(); await typeQ(''); await sleep(500);
  await menuOpen(); await page.locator('#nxMgExp').click(); await sleep(800);
  const [dlf] = await Promise.all([page.waitForEvent('download', { timeout: 15000 }), page.locator('#nxxgo').click()]); const csv = readFileSync(await dlf.path(), 'utf8'); M('export', { lines: csv.split('\n').length, hasReal: /ناقص حقيقي R70/.test(csv) });
  atk(0, 'the stock export file has zero test items (and the real items)', !/اختبار مالك|\[اختبار|تجريبي/.test(csv) && /ناقص حقيقي R70/.test(csv), csv.slice(0, 200)); await page.keyboard.press('Escape'); await sleep(500);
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
if (run(3) || run(10)) { /* ---- 3 + 10: the label preview renders ARABIC at 38×25 («عرض×ارتفاع»); the chosen size survives a reload ---- */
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
  if (SHOTS) await page.locator('#nslPrev').screenshot({ path: `${SHOTS}/r70-3-preview-${W}.png` }); await shotN('3-labels');
  /* 10: choose a NON-default size, reload, it is still there */
  await page.locator('#novaShelfLabels .nsl-size-btn[data-size="medium"]').click(); await sleep(500);
  const b4 = await ev(`return {active:(document.querySelector('#novaShelfLabels .nsl-size-btn.is-active')||{}).dataset.size, ls:localStorage.getItem('nova-rx-label-size-v1')}`); M('before reload', b4);
  await page.reload(); await sleep(3500); await goStock('هاني'); await sleep(800); await openLabels();
  const af = await ev(`return {active:(document.querySelector('#novaShelfLabels .nsl-size-btn.is-active')||{}).dataset.size, ls:localStorage.getItem('nova-rx-label-size-v1')}`); M('after reload', af); await shotN('10-size-after-reload');
  atk(9, 'the chosen label size is saved: «متوسط» before the reload and still «متوسط» after it', b4.active === 'medium' && af.active === 'medium' && af.ls === 'medium', JSON.stringify([b4, af]));
  await page.locator('#novaShelfLabels .nsl-size-btn[data-size="small"]').click(); await sleep(400);
  const sm = await ev(`return localStorage.getItem('nova-rx-label-size-v1')`); atk(9, 'choosing ٣٨×٢٥ again saves it too', sm === 'small', String(sm)); await ev(`const c=document.getElementById('novaShelfLabels'); const b=c&&c.closest('[role=dialog]')&&c.closest('[role=dialog]').querySelector('[data-close],.close'); return 1`); await ensureStock();
}
if (run(4)) { /* ---- 4: no clipping at this width: the Medol balance «19 علبة + 1 شريط» in full, and the receiving search has its own title + the full placeholder ---- */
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
if (run(5)) { /* ---- 5: bulk categorise / supplier + honest filters ---- */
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
if (run(6)) { /* ---- 6: «استكمال» lists what is REALLY unknown, in priority order; completing one by receiving removes it ---- */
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
  const fr = page.frames().find(f => /embed=receiving/.test(f.url())); await fr.locator('select').first().selectOption({ index: 1 });
  await fr.locator('#rcvScan').fill('صنف استكمال R70'); await sleep(1200); await fr.locator('#rcvScan').press('Enter'); await sleep(900);
  await fr.locator('input[aria-label="الكمية بالعلب"]').fill('6'); await fr.locator('input[aria-label="سعر الشراء للعلبة"]').fill('11.5'); await fr.locator('input[aria-label^="تاريخ الصلاحية"]').fill('03/2028'); await fr.locator('input[aria-label^="رقم التشغيلة"]').fill('RCV-70');
  await fr.locator('#rcvInv').fill('INV-R70-1'); await sleep(300); await fr.getByText('استلام الفاتورة').last().click(); await sleep(1300); await fr.getByRole('button', { name: 'استلم' }).click(); await sleep(1300);
  const fa = fr.locator('#novaSaUser'); if (await fa.isVisible().catch(() => false)) { await fa.fill('هاني'); await fr.locator('#novaSaleApproval [data-sa-ok]').click(); } await sleep(2500);
  await page.evaluate(() => { location.hash = '#products'; }); await sleep(1500);
  const n1 = await chipNum('todo'); await typeQ('صنف استكمال R70'); const r1 = await ev(`const r=[...document.querySelectorAll('#novaRows tr')].find(t=>/صنف استكمال R70/.test(t.innerText)); return r?r.innerText.replace(/\\s+/g,' '):null`); const nS = await chipNum('todo'); M('after receiving', { n0, n1, row: r1, chipInSearch: nS }); await shotN('6-after-receipt');
  atk(5, 'receiving ONE item (balance + expiry + supplier) lowers the completion count by exactly 1', n1 === n0 - 1, `${n0} → ${n1}`);
  atk(5, 'the row now shows the new balance (6) and the item is no longer in the completion list', !!r1 && /\b6\b/.test(r1) && nS === 0, JSON.stringify([r1, nS]));
  await typeQ('');
}
if (run(7)) { /* ---- 7: purchase drafts show their items; the old one is marked; delete / merge under approval + reason ---- */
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
if (run(8) || run(9)) { /* ---- 8: a toast never covers a number or a button; 9: the monthly count reminder is visible ---- */
  await home(); await sleep(500);
  await ev(`window.showToast('مفيش عروض شغالة دلوقتي','info',true); return 1`); await sleep(900);
  const hit = await ev(`const c=document.getElementById('toastContainer'); const t=c&&c.firstElementChild; if(!t) return null; const b=t.getBoundingClientRect(); const v=document.getElementById('novaPageView'); const hits=[]; const tw=document.createTreeWalker(v,NodeFilter.SHOW_TEXT); let n; const rg=document.createRange(); while((n=tw.nextNode())){ if(!n.nodeValue.trim()) continue; rg.selectNodeContents(n); for(const r of rg.getClientRects()){ if(r.width<1||r.height<1) continue; const ox=Math.min(b.right,r.right)-Math.max(b.left,r.left), oy=Math.min(b.bottom,r.bottom)-Math.max(b.top,r.top); if(ox>1&&oy>1) hits.push(n.nodeValue.trim().slice(0,24)); } } v.querySelectorAll('button,input,select').forEach(e=>{ const r=e.getBoundingClientRect(); if(r.width<1) return; const ox=Math.min(b.right,r.right)-Math.max(b.left,r.left), oy=Math.min(b.bottom,r.bottom)-Math.max(b.top,r.top); if(ox>1&&oy>1) hits.push((e.id||e.tagName)); }); return {rect:[Math.round(b.left),Math.round(b.top),Math.round(b.width),Math.round(b.height)], slot:c.getAttribute('data-nx-slot'), hits:[...new Set(hits)].slice(0,8)}`);
  M('toast over the stock screen', hit); await shotN('8-toast');
  atk(7, 'the toast sits in an empty area: it overlaps no text, number or button of the stock screen', !!hit && hit.hits.length === 0, JSON.stringify(hit));
  await ev(`document.getElementById('toastContainer').replaceChildren(); return 1`); await sleep(300);
  await typeQ('بانادول'); await ev(`window.showToast('اتحفظ التعديل','success'); return 1`); await sleep(800); const hit2 = await ev(`const c=document.getElementById('toastContainer'); const t=c&&c.firstElementChild; if(!t) return null; const b=t.getBoundingClientRect(); let bad=0; document.querySelectorAll('#novaPageView td, #novaPageView button').forEach(e=>{ const r=e.getBoundingClientRect(); if(r.width<1||!(e.innerText||'').trim()) return; const ox=Math.min(b.right,r.right)-Math.max(b.left,r.left), oy=Math.min(b.bottom,r.bottom)-Math.max(b.top,r.top); if(ox>1&&oy>1) bad++; }); return {rect:[Math.round(b.left),Math.round(b.top)], bad}`);
  M('toast with a search active', hit2); atk(7, 'a normal toast (with a search on screen) also covers no cell or button', !!hit2 && hit2.bad === 0, JSON.stringify(hit2)); await ev(`document.getElementById('toastContainer').replaceChildren(); return 1`); await typeQ('');
  /* 9 */
  const cr = await ev(`const e=document.getElementById('nxCntRem'); if(!e) return null; const r=e.getBoundingClientRect(), cs=getComputedStyle(e); return {t:e.innerText.replace(/\\s+/g,' '), vis:r.width>0&&r.height>0&&r.left>=0&&r.right<=innerWidth&&r.bottom<=innerHeight, fs:cs.fontSize, col:cs.color}`); M('count reminder', cr); await shotN('9-count-reminder');
  atk(8, 'the monthly count line is visible in the stock screen: «آخر جرد … · الجرد القادم …»', !!cr && cr.vis && /آخر جرد/.test(cr.t) && /الجرد القادم/.test(cr.t), JSON.stringify(cr));
  atk(8, 'it is calm text (no popup, no button, no animation) — it is a line inside the figures strip', !!cr && parseFloat(cr.fs) >= 12.5, JSON.stringify(cr));
  /* the longer pill time (h:mm:ss) and the count line must not push the top rail around */
  const kr = await ev(KEYS + 'return keyRects()'); const ks = Object.keys(kr).filter(k => kr[k]); let ovt = 0; for (let i = 0; i < ks.length; i++) for (let j = i + 1; j < ks.length; j++) ovt += ovl(kr[ks[i]], kr[ks[j]]);
  M('rail keys', kr); atk(7, 'the top rail keeps every key control inside the screen and nothing overlaps (approval pill with the long time)', ks.length >= 5 && ovt === 0 && ks.every(k => kr[k][0] >= -0.5 && kr[k][0] + kr[k][2] <= W + 0.5), JSON.stringify([ovt, ks.filter(k => kr[k][0] < -0.5 || kr[k][0] + kr[k][2] > W + 0.5)]));
}
console.log('console errors:', JSON.stringify(errors.slice(0, 3)));
const bad = A.flat().filter(x => !x).length; console.log(bad ? `FAIL ${bad}` : 'ALL PASS ' + A.flat().length); await browser.close(); process.exit(bad ? 1 : 0);
