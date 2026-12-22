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
const shotN = async n => { if (SHOTS) await page.screenshot({ path: `${SHOTS}/r77-${n}-${W}.png` }); };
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
if (run(1)) { /* ---- R77 items 3,4,5: one order, different-name section, strength narrowing ---- */
  const nz = s => String(s || '').replace(/[\s().]/g, '').replace(/مجم|مج/g, '').replace(/ة/g, 'ه').replace(/[إأآ]/g, 'ا').slice(0, 9);
  const saleList = async q => { await page.locator('[data-page="sale"]').first().click(); await sleep(900); await page.locator('#mainSearchInput').click(); await page.keyboard.press('Control+A'); await page.keyboard.press('Delete'); await page.keyboard.type(q, { delay: 30 }); await sleep(1600);
    return ev(`const b=document.getElementById('suggestionsBox'); const kids=[...b.children]; const sf=kids.findIndex(c=>c.classList&&c.classList.contains('nx-gh-sub')); const lim=sf<0?kids.length:sf; const rows=[], heads=[], otherIdx=[]; kids.forEach((c,i)=>{ if(i>=lim) return; if(c.classList.contains('suggestion-item')){ rows.push({t:(c.querySelector('.sugg-product-text')||c).textContent.replace(/\\s+/g,' ').trim(), flag:[...c.querySelectorAll('[data-nx-flag]')].map(x=>x.getAttribute('data-nx-flag')+':'+x.textContent.trim()), sec:heads.length}); } else if(c.classList.contains('nx-gh')) heads.push(c.textContent.replace(/\\s+/g,' ').trim()); }); return {rows, heads}`); };
  const stockList = async q => { await ensureStock(); await typeQ(q); await sleep(900);
    return ev(`const rows=[...document.querySelectorAll('#novaRows tr')].filter(t=>!t.classList.contains('nx-sec')).map(t=>({t:t.cells[0].textContent.replace(/\\s+/g,' ').trim(), hid:(t.querySelector('.nx-hid')||{}).textContent||''})); const sec=(document.querySelector('#novaRows tr.nx-sec')||{}).textContent||''; return {rows, sec, scope:(document.getElementById('nxScope')||{}).textContent||''}`); };
  const R = {}, TB = [];
  for (const q of ['باراسيتامول', 'paracetamol', 'cetamol', 'cetal', 'panadol', 'ميدول', 'سيتال']) {
    const sa = await saleList(q); const st = await stockList(q);
    const sN = sa.rows.map(r => nz(r.t)), tN = st.rows.filter(r => !/منتهي|مكررة/.test(r.hid)).map(r => nz(r.t));
    const same = sN.length === tN.length && sN.every((n, i) => n === tN[i]);
    R[q] = { sa, st, sN, tN, same }; TB.push([q, sa.rows.length, st.rows.length, same ? 'نفس الترتيب' : 'مختلف']);
  }
  M('TABLE order stock vs sale', TB.map(r => r.join('|')).join(' ; '));
  for (const q of Object.keys(R)) { if (!R[q].same) M('DIFF ' + q, JSON.stringify({ sale: R[q].sN, stock: R[q].tN })); }
  for (const q of Object.keys(R)) atk(3, '«' + q + '»: stock and sale show the SAME rows in the SAME order (count ' + R[q].sa.rows.length + ')', R[q].same && R[q].sN.length > 0, JSON.stringify([R[q].sN, R[q].tN]));
  /* 4 specifics */
  const ce = R['cetal'].sN; const i500 = ce.findIndex(n => /500/.test(n)), i1000 = ce.findIndex(n => /1000/.test(n));
  M('cetal order', R['cetal'].sa.rows.map(r => r.t.slice(0, 22)));
  /* 3: سيتالو */
  const sc = R['سيتال'];
  const citS = sc.sa.rows.map((r, i) => /سيتالو/.test(r.t) ? i : -1).filter(i => i >= 0), citT = sc.st.rows.map((r, i) => /سيتالو/.test(r.t) ? i : -1).filter(i => i >= 0);
  M('سيتال: heads (sale)', sc.sa.heads); M('سيتال: stock section', sc.st.sec);
  atk(2, '«سيتال» (sale): سيتالو 20/40 is NOT mixed with the cetal rows — it sits after every «سيتال …» row, under its own warning heading «مادة مختلفة»', citS.length === 2 && citS.every(i => sc.sa.rows[i].sec >= 1 && sc.sa.rows.slice(0, citS[0]).every(r => !/سيتالو/.test(r.t)) && /مادة مختلفة/.test(sc.sa.heads[sc.sa.rows[i].sec - 1] || '')) && sc.sa.rows[citS[0]].flag.some(f => /other/.test(f)), JSON.stringify([citS, sc.sa.heads, sc.sa.rows.map(r => r.t.slice(0, 14) + '/' + r.sec)]));
  atk(2, '«سيتال» (stock): the same — سيتالو is in its own section at the bottom with the explicit warning text and a «مادة مختلفة» mark on each row', citT.length === 2 && /مادة مختلفة/.test(sc.st.sec) && sc.st.rows.slice(citT[0]).every(r => /مادة مختلفة/.test(r.hid)) && sc.st.rows.slice(0, citT[0]).every(r => !/سيتالو/.test(r.t)), JSON.stringify([citT, sc.st.sec, sc.st.rows.map(r => r.t.slice(0, 12) + '/' + r.hid)]));
  atk(2, '«سيتال» main count heading shows the 7 cetal rows only (not 9)', sc.sa.rows.filter(r => !/سيتالو/.test(r.t)).length === 7 && sc.sa.heads.some(h => /^«سيتال» — 7 صنف/.test(h)), JSON.stringify(sc.sa.heads));
  /* 5: strength narrows */
  const s5 = await saleList('باراسيتامول 500 مجم'); const k5 = await stockList('باراسيتامول 500 مجم'); const s5b = await saleList('paracetamol 1000'); const k5b = await stockList('paracetamol 1000');
  M('باراسيتامول 500 مجم sale', s5.rows.map(r => r.t.slice(0, 24))); M('باراسيتامول 500 مجم stock', k5.rows.map(r => r.t.slice(0, 24))); M('heads', s5.heads);
  atk(4, '«باراسيتامول 500 مجم» (sale): every row is a 500 strength (no 1000), fewer than the 11–13 of the plain ingredient search', s5.rows.length > 0 && s5.rows.length < R['باراسيتامول'].sa.rows.length && s5.rows.every(r => /500/.test(r.t) && !/1000/.test(r.t)) && s5.heads.some(h => /مقيّد بالتركيز 500/.test(h)), JSON.stringify([s5.rows.length, s5.rows.map(r => r.t.slice(0, 20)), s5.heads]));
  atk(4, '«باراسيتامول 500 مجم» (stock): the same rows in the same order', k5.rows.length === s5.rows.length && k5.rows.every((r, i) => nz(r.t) === nz(s5.rows[i].t)), JSON.stringify([k5.rows.map(r => r.t.slice(0, 14)), s5.rows.map(r => r.t.slice(0, 14))]));
  atk(4, '«paracetamol 1000» (both screens): only the 1000 item(s)', s5b.rows.length >= 1 && s5b.rows.every(r => /1000/.test(r.t)) && k5b.rows.length === s5b.rows.length && k5b.rows.every(r => /1000/.test(r.t)), JSON.stringify([s5b.rows.map(r => r.t.slice(0, 20)), k5b.rows.map(r => r.t.slice(0, 20))]));
  await shotN('77-1-stock-cetal-section');
}
if (run(2)) { /* ---- R77 item 1: ONE count behind header tiles, tabs and cards; compact blind cards ---- */
  const fix = async extra => { await ev(`const now=Date.now(); const mk=(i,st,mins,name,addr,col,drv,x)=>Object.assign({id:'LJ-R77'+i,invoiceId:'inv-r77-'+i,invoiceNo:'S-9100'+i,customer:name,phone:'0100000000'+i,address:addr,fee:15,total:col+15,collect:col,pay:[{m:'cod',a:col}],driverId:drv?'D-R77':'',driverName:drv?'سامي طيار':'',status:st,at:now-mins*60000,outAt:st==='out'?now-mins*60000+60000:0,got:0,log:[]},x||{}); const jobs=[mk(1,'waiting',5,'منى فتحي','12 شارع النصر',120),mk(2,'waiting',70,'ليلى حسن','5 ش الجامعة',85.5),mk(3,'out',20,'أحمد سعيد','برج الأمل',240,1),mk(4,'out',95,'هبة مصطفى','عمارة 7 المعادي',60,1),mk(5,'delivered',30,'خالد عمر','ش 9 الرحاب',310,1,{doneAt:now-20*60000}),mk(6,'delivered',3000,'نورا علي','المنيل',45,1,{at:now-3000*60000,doneAt:now-2900*60000})${extra?',mk(7,"out",15,"سمر جمال","الهرم",150,1,{got:50}),mk(8,"failed",200,"عمرو حسن","فيصل",99,1,{retN:1}),mk(9,"out",25,"رنا ماهر","الزمالك",70,1,{retN:1})':''}]; localStorage.setItem('nova-rx-dlv-local-v1',JSON.stringify({drivers:[{id:'D-R77',name:'سامي طيار',local:true,synced:false}],jobs,ledger:[]})); return jobs.length`); };
  const read = () => ev(`const k={}; document.querySelectorAll('.dlv-kpi').forEach(e=>{k[e.querySelector('small').textContent.trim()]=e.querySelector('b').textContent.trim()}); const chips={}; document.querySelectorAll('.dlv-f').forEach(c=>{chips[c.getAttribute('data-dlv-filter')]=c.querySelector('em').textContent.trim()}); const cards=[...document.querySelectorAll('.dlv-job')].filter(c=>c.getBoundingClientRect().height>0).map(c=>({st:c.getAttribute('data-st'), txt:c.innerText.replace(/\\s+/g,' ').trim(), h:Math.round(c.getBoundingClientRect().height), w:Math.round(c.getBoundingClientRect().width)})); return {k, chips, cards, blind:document.getElementById('novaDlvView').classList.contains('nx-dlv-blind')}`);
  const pairs = [['جاهز', 'ready'], ['مع الطيار', 'out'], ['اتسلّم', 'delivered'], ['محتاج يرجع', 'failed']];
  const check = async (label, extra, blindExpected) => {
    await fix(extra); await page.locator('[data-page="sale"]').first().click(); await sleep(700); await page.locator('#novaDlvTab').click(); await sleep(2600);
    const r = await read(); M(label + ' tiles', r.k); M(label + ' chips', r.chips);
    const bad = pairs.filter(([a, c]) => String(r.k[a]) !== String(r.chips[c]));
    atk(0, label + ': header tiles and tabs agree (جاهز / مع الطيار / اتسلّم / محتاج يرجع), tiles ' + JSON.stringify(pairs.map(([a]) => r.k[a])) + ' tabs ' + JSON.stringify(pairs.map(([, c]) => r.chips[c])), bad.length === 0 && r.blind === blindExpected, JSON.stringify([r.k, r.chips, bad]));
    const res = {}; for (const f of ['open', 'ready', 'out', 'failed', 'delivered', 'all']) { const el = page.locator('.dlv-f[data-dlv-filter="' + f + '"]'); if (!(await el.count())) continue; await el.click(); await sleep(800); const rr = await read(); res[f] = [rr.chips[f], rr.cards.length]; }
    M(label + ' chip vs cards', res);
    atk(0, label + ': every tab number equals the cards it lists', Object.keys(res).every(f => Number(res[f][0]) === res[f][1]), JSON.stringify(res));
    await page.locator('.dlv-f[data-dlv-filter="open"]').click(); await sleep(500); return r;
  };
  for (const extra of [false, true]) {
    const r0 = await check('blind ' + (extra ? 'S2' : 'S1'), extra, true);
    if (!extra) { await shotN('77-2-delivery-blind'); const rr = await read(); atk(0, 'blind cards are compact: one row each (≤ 64px high) and still say why the details are hidden', rr.cards.length > 0 && rr.cards.every(c => c.h <= 64 && /بتظهر بعد اعتماد/.test(c.txt)), JSON.stringify(rr.cards.map(c => [c.h, c.w]))); }
  }
  await page.locator('#nxDlvUnlock button').click(); await sleep(1200); await approve('هاني'); await sleep(2500);
  for (const extra of [true, false]) { const r1 = await check('approved ' + (extra ? 'S2' : 'S1'), extra, false); if (extra) { await shotN('77-2-delivery-approved'); atk(0, 'approved cards show customer, address and amount to collect', r1.cards.length > 0 && r1.cards.every(c => /(\d)/.test(c.txt) && c.h <= 170), JSON.stringify(r1.cards.map(c => [c.h, c.txt.slice(0, 50)]))); } }
  await ev(`localStorage.removeItem('nova-rx-dlv-local-v1'); return 1`);
}
if (run(13)) {
  await toSale(); await sleep(600);
  await page.mouse.click(...(await (async()=>{const b=await page.locator('#searchModeTag').boundingBox(); return [b.x+b.width/2,b.y+b.height/2]})())); await sleep(700);
  await ev(`const a=document.activeElement; if(a&&a.blur) a.blur(); return 1`);
  const g = await ev(`const i=document.getElementById('uxCustPick'); if(!i) return null; const r=i.getBoundingClientRect(); const top=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2); return {x:r.left+r.width/2,y:r.top+r.height/2,top:top&&(top.id||top.className||top.tagName)}`);
  M('picker box center + element on top', g);
  await page.mouse.click(g.x, g.y); await page.keyboard.type('محمد', { delay: 30 }); await sleep(500);
  const v = await ev(`return {val:(document.getElementById('uxCustPick')||{}).value, act:document.activeElement.id}`);
  await shotN('77-cust-first-click');
  atk(12, 'customer search: first mouse click focuses the box and typing lands in it at once', g && v.val === 'محمد' && v.act === 'uxCustPick', JSON.stringify({ g, v }));
  await page.keyboard.press('Escape'); await sleep(300);
}
if (run(13)) {
  await toSale(); await sleep(600);
  const bt = await ev(`const c=[...document.querySelectorAll('button,[role=button]')].filter(x=>{const r=x.getBoundingClientRect();return r.width>0&&r.top<200&&/عميل/.test(x.textContent||'')&&(x.textContent||'').length<40}); const b=c[0]; if(!b) return {none:1,all:[...document.querySelectorAll('button')].filter(x=>x.getBoundingClientRect().width>0&&x.getBoundingClientRect().top<200).map(x=>x.id+'|'+(x.textContent||'').trim().slice(0,15))}; const r=b.getBoundingClientRect(); return {x:r.left+r.width/2,y:r.top+r.height/2,id:b.id,t:(b.textContent||'').trim().slice(0,20)}`);
  M('customer button', bt);
  if (bt && bt.x) {
    await page.mouse.click(bt.x, bt.y); await sleep(900);
    const g2 = await ev(`const i=document.getElementById('uxCustPick'); if(!i) return {none:1, act:document.activeElement.id||document.activeElement.tagName}; const r=i.getBoundingClientRect(); const top=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2); return {x:r.left+r.width/2,y:r.top+r.height/2,w:r.width,h:r.height,top:top&&(top.id||top.className||top.tagName), act:document.activeElement.id||document.activeElement.tagName, list:(document.querySelector('.ux-cpick-list')||{}).childElementCount}`);
    M('picker via customer button: box + element on top + focus', g2);
    await ev(`const a=document.activeElement; if(a&&a.blur) a.blur(); return 1`);
    if (g2 && g2.x) { await page.mouse.click(g2.x, g2.y); await page.keyboard.type('احمد', { delay: 30 }); await sleep(500); }
    const v2 = await ev(`return {val:(document.getElementById('uxCustPick')||{}).value, act:document.activeElement.id}`);
    await shotN('77-cust-first-click-btn');
    atk(12, 'customer search opened from the «عميل نقدي» button: first click on the box focuses it and typing lands in it', g2 && /احمد$/.test(v2.val) && v2.act === 'uxCustPick', JSON.stringify({ g2, v2 }));
    const pts = await ev(`const c=document.querySelector('.search-container'); const r=c.getBoundingClientRect(); return [0.08,0.25,0.5,0.75,0.92].map(f=>({x:r.left+r.width*f,y:r.top+r.height/2}))`);
    const res = [];
    for (const p of pts) {
      await page.mouse.click(300, 400); await sleep(250);
      const top = await ev(`const e=document.elementFromPoint(arg.x,arg.y); return e&&(e.id||e.className||e.tagName)`, p);
      await page.mouse.click(p.x, p.y); await page.keyboard.type('س', { delay: 20 }); await sleep(150);
      const st = await ev(`const i=document.getElementById('uxCustPick'); return {act:document.activeElement.id||document.activeElement.tagName, len:(i||{}).value&&i.value.length}`);
      res.push({ x: Math.round(p.x), top, act: st.act });
    }
    M('click along the search box after leaving it: where it lands', res);
    atk(12, 'customer search: after leaving it, a click anywhere along the box goes straight back into it (points on the mode button itself leave the mode by design)', res.filter(r => r.top !== 'searchModeTag').every(r => r.act === 'uxCustPick') && res.filter(r => r.top !== 'searchModeTag').length >= 3, JSON.stringify(res));
    await page.keyboard.press('Escape'); await sleep(300);
  }
}
if (run(6) || run(7) || run(8) || run(14)) {
  const typeSale = async q => { await page.locator('#mainSearchInput').click(); await page.keyboard.press('Control+A'); await page.keyboard.press('Delete'); await page.keyboard.type(q, { delay: 30 }); await sleep(1500); };
  const mclick = async L => { await L.scrollIntoViewIfNeeded(); const b = await L.boundingBox(); await page.mouse.click(b.x + b.width / 2, b.y + b.height / 2); };
  const subsRows = () => ev(`const b=document.getElementById('suggestionsBox'); const kids=[...b.children]; const from=kids.findIndex(c=>c.classList.contains('nx-gh-sub')); const rows=(from<0?[]:kids.slice(from+1)).filter(c=>c.classList.contains('suggestion-item')).map(c=>({n:(c.querySelector('.sugg-primary')||c).textContent.replace(/\\s+/g,' ').trim().slice(0,40)})); return {from, rows}`);
  await page.locator('[data-page="sale"]').first().click(); await sleep(1500);
  /* ---- 6: the yellow banner and the rows agree: marked rows carry the mark ON the row ---- */
  await typeSale('cetal'); await shotN('77-6-cetal');
  const c6 = await ev(`const b=document.getElementById('suggestionsBox'); const banner=[...b.querySelectorAll('.nx-clash-note,.nx-gh')].map(x=>x.textContent.replace(/\\s+/g,' ').trim().slice(0,160)); const rows=[...b.querySelectorAll('.suggestion-item')].map(r=>({n:(r.querySelector('.sugg-primary')||r).textContent.replace(/\\s+/g,' ').trim().slice(0,30), clash:r.classList.contains('nx-clash'), pill:(()=>{const p=r.querySelector('[data-nx-flag=clash]'); if(!p) return ''; const q=p.getBoundingClientRect(); return q.width>0&&q.height>0 ? p.textContent.trim() : ''})(), bg:getComputedStyle(r).backgroundColor})); return {banner, rows}`);
  M('cetal rows (clash / pill / bg)', c6.rows.map(r => [r.n, r.clash, r.pill, r.bg]));
  const marked = c6.rows.filter(r => r.clash);
  atk(5, '«cetal»: the banner talks about marked rows AND every marked row carries a visible «تركيز مختلف» pill on the row itself (tinted row)', marked.length >= 1 && marked.every(r => /تركيز مختلف/.test(r.pill) && r.bg !== 'rgb(255, 255, 255)'), JSON.stringify([marked.length, marked.map(r => [r.n, r.pill, r.bg])]));
  /* ---- 7: a compound with no recorded ingredient says so, visibly ---- */
  await typeSale('بانادول'); await shotN('77-7-panadol');
  const c7 = await ev(`const rows=[...document.querySelectorAll('#suggestionsBox .suggestion-item')].map(r=>({n:(r.querySelector('.sugg-primary')||r).textContent.replace(/\\s+/g,' ').trim().slice(0,36), pill:(()=>{const p=r.querySelector('[data-nx-flag=noing]'); if(!p) return ''; const q=p.getBoundingClientRect(); return q.width>0&&q.height>0 ? p.textContent.trim() : ''})(), ing:!!r.querySelector('[data-nx-ing],.nx-ing')})); return rows`);
  M('panadol rows (name / noing pill)', c7.map(r => [r.n, r.pill]));
  const mig = c7.filter(r => /ميجرين|مايجرين|migraine/i.test(r.n));
  atk(6, 'بانادول ميجرين: the row shows «المادة الفعالة غير مسجّلة» visibly (no guess of the ingredient)', mig.length >= 1 && mig.every(r => /غير مسجّلة/.test(r.pill)), JSON.stringify(mig));
  /* ---- 8: substitute rows: every button on ONE line with its full name ---- */
  await typeSale('باراسيتامول 500');
  const idx = await ev(`const rs=[...document.querySelectorAll('#suggestionsBox .suggestion-item')]; const i=rs.findIndex(r=>r.querySelector('.nx-ra[data-ra=subs]')); return i`);
  await mclick(page.locator('#suggestionsBox .suggestion-item').nth(Math.max(0, idx)).locator('.nx-ra[data-ra=subs]')); await sleep(1800); await shotN('77-8-subs');
  const c8 = await ev(`const b=document.getElementById('suggestionsBox'); const btns=[...b.querySelectorAll('.nx-ra,.nx-strip,.nx-sub2 .nx-pill')].filter(x=>x.getBoundingClientRect().width>0).map(x=>{const r=x.getBoundingClientRect(); const lh=parseFloat(getComputedStyle(x).lineHeight)||18; return {t:x.textContent.replace(/\\s+/g,' ').trim(), lines:x.getClientRects().length, h:Math.round(r.height), sw:x.scrollWidth, cw:x.clientWidth, cut:x.scrollWidth>x.clientWidth+1, right:Math.round(r.right), bl:Math.round(b.getBoundingClientRect().right)}}); const bad=btns.filter(x=>x.cut||x.h>46||x.lines>1); return {n:btns.length, bad, texts:[...new Set(btns.map(x=>x.t))]}`);
  M('substitute buttons: texts', c8.texts); M('buttons wrapped/cut', c8.bad);
  atk(7, 'substitutes list: every button on one line and not cut (سجّل نقص / سجّل الشريط وبيع …)', c8.n >= 3 && c8.bad.length === 0, JSON.stringify(c8.bad.slice(0, 4)));
  const strip8 = c8.texts.some(t => /^سجّل الشريط وبيع$/.test(t));
  const shortTxt = c8.texts.some(t => /^سجّل نقص$/.test(t) || /سجل نقص|سجّل نقص/.test(t));
  atk(7, 'the full names appear: «سجّل الشريط وبيع» and «سجّل نقص»', strip8 && shortTxt, JSON.stringify(c8.texts));
  /* ---- 4 (subs order): the item window's alternatives = the sale's substitutes, same order ---- */
  const S1 = await subsRows(); const saleNames = S1.rows.map(r => r.n);
  await page.keyboard.press('Escape'); await sleep(300);
  await goStock('هاني'); await sleep(1500);
  await typeQ('باراسيتامول 500'); await sleep(900);
  // press the row's own «بدائل» (item 14) on the SAME item as the sale list used
  const firstSaleName = await ev(`const rs=[...document.querySelectorAll('#novaRows tr')].filter(r=>!r.classList.contains('nx-sec')); return rs.length`);
  M('stock rows for باراسيتامول 500', firstSaleName);
  const btn = await ev(`const bs=[...document.querySelectorAll('#novaRows .nx-alt-btn')]; return bs.map(b=>{const r=b.getBoundingClientRect(); const tr=b.closest('tr'); const tb=tr.getBoundingClientRect(); const name=tr.cells[0].textContent.replace(/\\s+/g,' ').trim().slice(0,40); const top=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2); const th=document.querySelector('.nova-prod-panel thead'); const thb=th?th.getBoundingClientRect().bottom:0; return {name, w:Math.round(r.width), h:Math.round(r.height), inRow:r.top>=tb.top-1&&r.bottom<=tb.bottom+1, vis:r.top>thb&&r.bottom<innerHeight, onTop:top===b}})`);
  M('stock «بدائل» buttons (first 4)', btn.slice(0, 4));
  atk(13, 'stock rows carry a «بدائل» button on the row (visible, in the row, clickable, ≥ 24px high)', btn.length >= 3 && btn.every(b => b.w > 30 && b.h >= 24 && b.inRow) && btn.filter(b => b.vis).length >= 2 && btn.filter(b => b.vis).every(b => b.onTop), JSON.stringify(btn.slice(0, 3)));
  await mclick(page.locator('#novaRows .nx-alt-btn').first()); await sleep(1500); await shotN('77-14-alts-open');
  const alts = await ev(`const s=document.getElementById('nx610Sec'); if(!s) return {none:1}; const det=[...s.querySelectorAll('details')].find(x=>/البدائل|Alternatives/.test((x.querySelector('summary')||{}).textContent||'')); const r=det?det.getBoundingClientRect():null; return {open:!!(det&&det.open), vis:!!r&&r.top>=0&&r.top<innerHeight, names:det?[...det.querySelectorAll('tr')].map(tr=>tr.cells[0]&&tr.cells[0].textContent.replace(/\\s+/g,' ').trim().slice(0,40)).filter(Boolean):[]}`);
  M('item window alternatives (opened from the row button)', alts);
  atk(13, '«بدائل» on the stock row opens the item window on its alternatives section (open, on screen, with rows)', !alts.none && alts.open && alts.vis && alts.names.length >= 1, JSON.stringify(alts));
  await closeWin();
}
if (run(10)) {
  await ensureStock(); await sleep(1500);
  const ovl = () => ev(`const out=[]; const els=[...document.querySelectorAll('#novaPageView button, #novaPageView select, #novaPageView input, #novaPageView a, #novaPageView [role=button]')].filter(e=>{const r=e.getBoundingClientRect(); return r.width>1&&r.height>1&&getComputedStyle(e).visibility!=='hidden'&&r.top<innerHeight&&r.bottom>0}); const rs=els.map(e=>({e, r:e.getBoundingClientRect()})); for(let i=0;i<rs.length;i++) for(let j=i+1;j<rs.length;j++){ const a=rs[i].r,b=rs[j].r; if(rs[i].e.contains(rs[j].e)||rs[j].e.contains(rs[i].e)) continue; if(/novaFilter/.test(rs[i].e.id+rs[j].e.id)) continue; const x=Math.min(a.right,b.right)-Math.max(a.left,b.left), y=Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top); if(x>2&&y>2) out.push([(rs[i].e.id||rs[i].e.tagName)+':'+(rs[i].e.textContent||'').trim().slice(0,14),(rs[j].e.id||rs[j].e.tagName)+':'+(rs[j].e.textContent||'').trim().slice(0,14),Math.round(x),Math.round(y)]) } const g=[...document.querySelectorAll('.nx-grp')].map(b=>{const r=b.getBoundingClientRect(); const box=b.closest('.inv-sel'); const br=box.getBoundingClientRect(); const grp=b.closest('.inv-group'); const gr=grp?grp.getBoundingClientRect():null; return {t:b.textContent.trim(), h:Math.round(r.height), inBox:r.top>=br.top-0.5&&r.bottom<=br.bottom+0.5, inGroup:!gr||(r.top>=gr.top-0.5&&r.bottom<=gr.bottom+0.5)}}); const chips=[...document.querySelectorAll('[data-xq]')].map(b=>{const r=b.getBoundingClientRect(); return [Math.round(r.top),Math.round(r.bottom)]}); const grpBottom=Math.max(...[...document.querySelectorAll('.inv-group')].map(x=>x.getBoundingClientRect().bottom)); const chipTop=Math.min(...chips.map(c=>c[0]).filter(v=>v>0)); return {out, g, grpBottom:Math.round(grpBottom), chipTop}`);
  const o10 = await ovl(); M('stock header: overlaps, group buttons, group bottom vs first chip top', o10); await shotN('77-10-stock-header');
  atk(9, 'stock header: no control overlaps another (incl. «صنّف المجموعة» / «عيّن مورد للمجموعة»)', o10.out.length === 0 && o10.g.length >= 2 && o10.g.every(x => x.inBox && x.inGroup), JSON.stringify(o10));
  /* returning to the stock screen: old search cleared, opened on «الكل» */
  await typeQ('سيتال'); await sleep(800);
  const s1 = await ev(`return {q:document.getElementById('novaFilter').value, rows:document.querySelectorAll('#novaRows tr').length}`); M('typed in stock', s1);
  await page.locator('[data-page="sale"]').first().click(); await sleep(1200);
  await page.locator('[data-page="products"]').first().click(); await sleep(1800);
  const s2 = await ev(`const all=document.querySelector('[data-xq]'); const pressed=[...document.querySelectorAll('[data-xq]')].filter(b=>b.getAttribute('aria-pressed')==='true').map(b=>b.textContent.replace(/\\s+/g,' ').trim().slice(0,20)); return {q:document.getElementById('novaFilter').value, rows:document.querySelectorAll('#novaRows tr').length, pressed, hasQ:!!document.getElementById('nxScope')&&document.getElementById('nxScope').textContent.replace(/\\s+/g,' ').slice(0,60), ss:(sessionStorage.getItem('nx-q')||'')}`);
  M('after leaving and coming back', s2); await shotN('77-10-back');
  atk(9, 'coming back to stock: the old search is gone, nothing is typed, the list is the full list', s2.q === '' && s2.rows > s1.rows && s2.ss === '', JSON.stringify([s1, s2]));
  atk(9, 'coming back to stock: opened on «الكل» (no other chip is on)', s2.pressed.length <= 1 && (!s2.pressed.length || /الكل/.test(s2.pressed[0])), JSON.stringify(s2.pressed));
  /* a chip left on is cleared too */
  await page.locator('[data-xq]').nth(3).click(); await sleep(700); const s3 = await ev(`return [...document.querySelectorAll('[data-xq]')].filter(b=>b.getAttribute('aria-pressed')==='true').map(b=>b.textContent.replace(/\\s+/g,' ').trim().slice(0,16))`);
  await page.locator('[data-page="sale"]').first().click(); await sleep(1000); await page.locator('[data-page="products"]').first().click(); await sleep(1800);
  const s4 = await ev(`return [...document.querySelectorAll('[data-xq]')].filter(b=>b.getAttribute('aria-pressed')==='true').map(b=>b.textContent.replace(/\\s+/g,' ').trim().slice(0,16))`);
  M('chip on before leaving -> after coming back', [s3, s4]);
  atk(9, 'a filter chip left on is cleared when coming back (opens on «الكل»)', s3.length >= 1 && !/الكل/.test(s3[0]) && s4.length <= 1 && (!s4.length || /الكل/.test(s4[0])), JSON.stringify([s3, s4]));
}
if (run(11)) {
  await page.locator('[data-page="sale"]').first().click(); await sleep(800);
  await ev(`window.novaShelfLabels.clear(); window.novaShelfLabels.addItem('012013مكج', 1); return 1`);
  const q0 = await ev(`return window.novaShelfLabels.queue().map(x=>[x.key,x.name,x.price])`); M('queue before opening (seeded junk like Nova had)', q0);
  await ev(`window.novaTools.open('novaShelfLabels'); return 1`); await sleep(1800);
  const qa = await ev(`const rows=document.querySelectorAll('#nslQueueWrap tbody tr'); return {rows:rows.length, txt:(document.getElementById('nslQueueWrap')||{}).textContent.replace(/\\s+/g,' ').slice(0,120), status:((document.getElementById('nslPruneNote')||{}).textContent||''), q:window.novaShelfLabels.queue().length}`);
  M('labels screen opened: queue + note', qa); await shotN('77-11-labels-open');
  atk(10, 'labels: the print queue opens EMPTY (the unnamed «012013مكج» entry is gone) and says what was removed', qa.q === 0 && /اتشال/.test(qa.status || '') && /مفيش|لا توجد/.test(qa.txt), JSON.stringify(qa));
  const inp = page.locator('#novaShelfLabels .nsl-search-wrap input');
  const lab = async q => { await inp.click(); await page.keyboard.press('Control+A'); await page.keyboard.press('Delete'); await page.keyboard.type(q, { delay: 35 }); await sleep(1000); return ev(`const rs=[...document.querySelectorAll('#novaShelfLabels .nsl-result-btn')].map(b=>b.textContent.replace(/\\s+/g,' ').trim()); return {n:rs.length, names:rs.map(t=>t.slice(0,60)), noPrice:rs.filter(t=>!/ج\\.م|EGP|سعر 0\\.00/.test(t)).length, zero:rs.filter(t=>/سعر 0\\.00/.test(t)).length, count:(document.getElementById('nslCount')||{}).textContent}`); };
  const L1 = await lab('باراسيتامول'); M('labels: باراسيتامول', L1); await shotN('77-11-labels-para');
  atk(10, 'labels «باراسيتامول»: the same 13 items as stock and sale (not 3)', L1.n === 13, JSON.stringify([L1.n, L1.names.slice(0, 5)]));
  atk(10, 'every label-search row shows its price (or «سعر 0.00»)', L1.n > 0 && L1.noPrice === 0, JSON.stringify(L1));
  atk(10, 'the zero-price count is explicit on the list («بسعر صفر: N» equal to the rows marked 0.00)', new RegExp('بسعر صفر: ' + L1.zero + '(?!\\d)').test(L1.count || ''), JSON.stringify([L1.count, L1.zero]));
  const L2 = await lab('سعر صفر'); M('labels: سعر صفر', [L2.n, L2.count]);
  atk(10, 'labels «سعر صفر»: explicit count line («صنف بسعر بيع صفر») still there', /بسعر بيع صفر|zero selling price/.test(L2.count || '') || L2.n === 0, JSON.stringify([L2.n, L2.count]));
  await ev(`window.novaShelfLabels.clear(); return 1`);
}
if (run(4)) {
  const typeSale = async q => { await page.locator('#mainSearchInput').click(); await page.keyboard.press('Control+A'); await page.keyboard.press('Delete'); await page.keyboard.type(q, { delay: 30 }); await sleep(1500); };
  const nm = t => String(t).split(/تركيز مختلف|فيه مادة|التركيز غير|مخزون غير/)[0].replace(/\s+/g, ' ').replace(/[A-Za-z0-9().:\-]+/g, '').replace(/مجم|مج|حبة|حبه|قرص/g, '').replace(/\s+/g, '').slice(0, 9);
  const res = [];
  for (const [q, key] of [['باراسيتامول 500', 'باراسيتامول 500'], ['سيتال 500', 'سيتال 500'], ['بانادول ادفانس 24', 'بانادول ادفانس 24']]) {
    await page.locator('[data-page="sale"]').first().click(); await sleep(1200); await page.keyboard.press('Escape');
    await typeSale(q);
    const idx = await ev(`const rs=[...document.querySelectorAll('#suggestionsBox .suggestion-item')]; return rs.findIndex(r=>r.querySelector('.nx-ra[data-ra=subs]') && /${key}/.test(r.textContent.replace(/\\s+/g,' ')))`);
    if (idx < 0) { res.push([q, 'no subs button on sale', [], []]); continue; }
    const itemName = await ev(`return [...document.querySelectorAll('#suggestionsBox .suggestion-item')][arg].querySelector('.sugg-primary').textContent.replace(/\\s+/g,' ').trim()`, idx);
    const L = page.locator('#suggestionsBox .suggestion-item').nth(idx).locator('.nx-ra[data-ra=subs]'); await L.scrollIntoViewIfNeeded(); const b = await L.boundingBox(); await page.mouse.click(b.x + b.width / 2, b.y + b.height / 2); await sleep(1800);
    const sale = await ev(`const b=document.getElementById('suggestionsBox'); const kids=[...b.children]; const from=kids.findIndex(c=>c.classList.contains('nx-gh-sub')); return (from<0?[]:kids.slice(from+1)).filter(c=>c.classList.contains('suggestion-item')).map(c=>(c.querySelector('.sugg-primary')||c).textContent.replace(/\\s+/g,' ').trim())`);
    await page.keyboard.press('Escape'); await sleep(300);
    await goStock('هاني'); await sleep(1500); await typeQ(q); await sleep(800);
    const fw = itemName.split(' ')[0], fnum = (itemName.match(/\d+/) || [''])[0];
    const row = await ev(`const tr=[...document.querySelectorAll('#novaRows tr')].find(r=>{ if(r.classList.contains('nx-sec')) return false; const t=r.cells[0].textContent.replace(/\\s+/g,' ').trim(); return t.indexOf(arg.w)===0 && t.indexOf(arg.n)>=0 && !!r.querySelector('.nx-alt-btn') }); if(!tr) return -1; return [...document.querySelectorAll('#novaRows tr')].indexOf(tr)`, { w: fw, n: fnum });
    let alts = [];
    if (row >= 0) { const bt = page.locator('#novaRows tr').nth(row).locator('.nx-alt-btn'); if (await bt.count()) { await bt.scrollIntoViewIfNeeded(); const bb = await bt.boundingBox(); await page.mouse.click(bb.x + bb.width / 2, bb.y + bb.height / 2); await sleep(1600);
      alts = await ev(`const s=document.getElementById('nx610Sec'); const det=s?[...s.querySelectorAll('details')].find(x=>/البدائل|Alternatives/.test((x.querySelector('summary')||{}).textContent||'')):null; return det?[...det.querySelectorAll('tr')].map(tr=>tr.cells[0]&&tr.cells[0].textContent.replace(/\\s+/g,' ').trim()).filter(Boolean):[]`); await closeWin(); } }
    res.push([q + ' -> ' + itemName.slice(0, 24), 'ok', sale.map(nm), alts.map(nm)]);
  }
  M('substitutes: sale list vs stock item window (normalised names)', res);
  atk(3, 'substitutes: the item window lists the SAME items in the SAME order as the sale «بدائل» list (3 items checked)', res.length === 3 && res.every(r => r[1] === 'ok' && r[2].length >= 1 && JSON.stringify(r[2].slice(0, 12)) === JSON.stringify(r[3].slice(0, 12))), JSON.stringify(res));
}
if (run(15)) {
  const r = await page.evaluate(async () => { const P=(window.NOVA_DEMO&&window.NOVA_DEMO.products)||[]; const pick=bc=>{const p=P.find(x=>String(x.barcode)===bc); return p&&{name:p.name, price:p.price}}; let src=null; try{ const j=await (await fetch('/data/emergency-stock.json')).json(); const f=c=>{const i=j.items.find(x=>String(x.code)===c); return i&&{code:c,namear:i.namear,price:i.price,units:i.units}}; src={a24:f('10025634'),a48:f('10023371')} }catch(e){ src={err:String(e)} } return {app:{a24:pick('10025634'),a48:pick('10023371')}, src}; }); //const P=(window.NOVA_DEMO&&window.NOVA_DEMO.products)||[]; const pick=bc=>{const p=P.find(x=>String(x.barcode)===bc); return p&&{name:p.name, price:p.price}}; let src=null; try{ const j=await (await fetch('/data/emergency-stock.json')).json(); const f=c=>{const i=j.items.find(x=>String(x.code)===c); return i&&{code:c,namear:i.namear,price:i.price,units:i.units}}; src={a24:f('10025634'),a48:f('10023371'),b24:f('30012153')} }catch(e){ src={err:String(e)} } return {app:{a24:pick('10025634'),a48:pick('10023371')}, src}`.replace('return {app', 'return {app'));
  M('Panadol Advance 24 / 48: price in the app vs the source file (nothing changed)', r);
  atk(14, 'item 15: the prices are unchanged (24 = 31, 48 = 92) and equal the emergency stock export (STOCK LIVE 2026-11-09) — flagged in the report, not edited', r.app.a24 && r.app.a48 && Number(r.app.a24.price) === 31 && Number(r.app.a48.price) === 92 && r.src.a24 && r.src.a24.price === 31 && r.src.a48 && r.src.a48.price === 92, JSON.stringify(r));
}
if (run(9)) {
  const typeSale = async q => { await page.locator('#mainSearchInput').click(); await page.keyboard.press('Control+A'); await page.keyboard.press('Delete'); await page.keyboard.type(q, { delay: 30 }); await sleep(1400); };
  await page.locator('[data-page="sale"]').first().click(); await sleep(1500); await page.keyboard.press('Escape'); await sleep(300);
  await ev(`const l=window.novaCartLines&&window.novaCartLines(); return l?l.length:0`);
  await typeSale('بانادول ادفانس 24'); await page.locator('#suggestionsBox .suggestion-item').first().click(); await sleep(900);
  const lines0 = await ev(`return window.novaCartLines().length`);
  const n0 = await ev('return window.novaSales.list().length');
  for (let t = 0; t < 4; t++) { const c = page.locator('#nxP_cash'); await c.click(); await sleep(150); await page.keyboard.press('Control+A'); await page.keyboard.type('500', { delay: 20 }); await sleep(350); if ((await page.locator('#btnCheckout').getAttribute('aria-disabled')) !== 'true') break; }
  await page.locator('#btnCheckout').click({ timeout: 8000 }); await page.waitForFunction(n => window.novaSales.list().length > n, n0, { timeout: 8000 }); const tSale = Date.now(); await sleep(700);
  const cardInfo = () => ev(`const c=document.getElementById('novaSaleDone'); if(!c||!c.classList.contains('show')) return {shown:false}; const r=c.getBoundingClientRect(); const u=c.querySelector('[data-act=undo]'); const ur=u&&u.getBoundingClientRect(); const hit=[]; const x=(n,e)=>{ if(!e) return; const q=e.getBoundingClientRect(); if(q.width>0&&q.height>0&&!(r.right<=q.left||r.left>=q.right||r.bottom<=q.top||r.top>=q.bottom)) hit.push(n) }; x('strip',document.getElementById('nxHome')); x('table',document.querySelector('.pos-root .table-container')); x('bar',document.getElementById('nxSaleBar')); x('search',document.querySelector('.search-container')); x('stamp',document.getElementById('nxBuild')); document.querySelectorAll('.pos-root button').forEach((b,i)=>{ if(!c.contains(b)) x('btn'+i+':'+(b.innerText||'').trim().slice(0,10),b) }); return {shown:true, rect:[Math.round(r.left),Math.round(r.top),Math.round(r.width),Math.round(r.height)], inView:r.bottom<=innerHeight&&r.right<=innerWidth&&r.left>=0, undo:u?{t:u.textContent.trim(), w:Math.round(ur.width), h:Math.round(ur.height), top:(()=>{const e=document.elementFromPoint(ur.left+ur.width/2,ur.top+ur.height/2); return e===u})()}:null, hit}`);
  const c1 = await cardInfo(); M('card at 0.7 s', c1); await shotN('77-9-card');
  atk(8, 'sale-success card has a «تراجع» button inside it, on screen, clickable (not covered)', c1.shown && c1.inView && c1.undo && /تراجع/.test(c1.undo.t) && c1.undo.top && c1.undo.h >= 24, JSON.stringify(c1));
  atk(8, 'the card covers no search / table / pay bar / button / strip / build stamp', c1.shown && c1.hit.length === 0, JSON.stringify(c1.hit));
  await sleep(Math.max(0, 6500 - (Date.now() - tSale))); const c6 = await cardInfo();
  await sleep(Math.max(0, 15500 - (Date.now() - tSale))); const c15 = await cardInfo();
  M('card still shown at 6.5 s / 15.5 s', [c6.shown, c15.shown]);
  atk(8, 'the card (with «تراجع») stays on screen well past the old 5 s — still there at 6.5 s and at 15.5 s', c6.shown && c15.shown, JSON.stringify([c6.shown, c15.shown]));
  /* press undo with the mouse: approval, sale voided, items back */
  const ub = await ev(`const u=document.querySelector('#novaSaleDone [data-act=undo]'); if(!u) return null; const r=u.getBoundingClientRect(); return {x:r.left+r.width/2,y:r.top+r.height/2}`);
  const num9 = await ev(`return document.querySelector('#novaSaleDone .nsd-text small')?.textContent.trim()`); const lenB = await ev('return window.novaSales.list().length'); const stB = await ev(`const s=window.novaSales.list().find(x=>String(x.number)===arg); return s?(window.novaSales.isCancelled(s.id)?'cancelled':'final'):'?'`, num9);
  if (ub) { await page.mouse.click(ub.x, ub.y); await sleep(1000); await shotN('77-9-undo-approval'); }
  const needAp = await page.locator('#novaSaUser').isVisible().catch(() => false);
  await approve('هاني'); await sleep(900);
  const after = await ev(`const l=window.novaSales.list(); const s=l[l.length-1]||l[0]; const cancelled=(window.novaSales.cancelled?window.novaSales.cancelled():[]); return {lines:window.novaCartLines().length, last:s&&(s.status||''), canc:cancelled.length, card:!!(document.getElementById('novaSaleDone')&&document.getElementById('novaSaleDone').classList.contains('show'))}`);
  M('after undo (needed approval / state)', [needAp, after]); await shotN('77-9-after-undo');
  atk(8, 'press «تراجع» (approval by the manager): the items are back in the invoice and the card is gone', after.lines >= lines0 && !after.card, JSON.stringify([lines0, after]));
  const stA = await ev(`const s=window.novaSales.list().find(x=>String(x.number)===arg); return s?(window.novaSales.isCancelled(s.id)?'cancelled':'final'):'(gone from list)'`, num9); const lenA = await ev('return window.novaSales.list().length');
  M('sale ' + num9 + ': status before -> after, list length before -> after', [stB, stA, lenB, lenA]);
  atk(8, 'after «تراجع» that sale is really void (no longer a final sale)', stB === 'final' && stA !== 'final', JSON.stringify([stB, stA, lenB, lenA]));
  await sleep(300);
  /* the card leaves by itself after ~20 s when nobody presses it */
  await ev(`window.novaCartLines().length ? 0 : 0; return 1`);
  await typeSale('ميدول'); await page.locator('#suggestionsBox .suggestion-item').first().click().catch(() => {}); await sleep(900);
  const n1 = await ev('return window.novaSales.list().length');
  for (let t = 0; t < 4; t++) { const c = page.locator('#nxP_cash'); await c.click(); await sleep(150); await page.keyboard.press('Control+A'); await page.keyboard.type('500', { delay: 20 }); await sleep(350); if ((await page.locator('#btnCheckout').getAttribute('aria-disabled')) !== 'true') break; }
  await page.locator('#btnCheckout').click({ timeout: 8000 }); await page.waitForFunction(n => window.novaSales.list().length > n, n1, { timeout: 8000 }); const t2 = Date.now();
  await sleep(Math.max(0, 18500 - (Date.now() - t2))); const c18 = await cardInfo(); await sleep(Math.max(0, 23500 - (Date.now() - t2))); const c23 = await cardInfo();
  M('second sale: shown at 18.5 s / 23.5 s', [c18.shown, c23.shown]);
  atk(8, 'untouched, the card is still there at 18.5 s and gone by 23.5 s (20 s)', c18.shown && !c23.shown, JSON.stringify([c18.shown, c23.shown]));
}
if (run(12) || run(2)) {
  const pages = await ev(`return [...new Set([...document.querySelectorAll('.nova-nav-row [data-page], [data-page]')].filter(b=>b.getBoundingClientRect().width>0).map(b=>b.getAttribute('data-page')))]`); M('nav pages', pages);
  /* ---- 12: no «(عرض)» next to «no offers» ---- */
  await ev(`localStorage.removeItem('nova-rx-offers-v1'); return 1`);
  await page.locator('[data-page="sale"]').first().click(); await sleep(1500);
  await page.locator('#mainSearchInput').click(); await page.keyboard.press('Control+A'); await page.keyboard.press('Delete'); await page.keyboard.type('ميدول', { delay: 35 }); await sleep(1400);
  const r12 = await ev(`const rows=[...document.querySelectorAll('#suggestionsBox .suggestion-item')].map(r=>r.textContent.replace(/\\s+/g,' ').trim().slice(0,70)); const h=document.getElementById('nxHome'); return {rows, strip:h&&!h.hidden?h.textContent.replace(/\\s+/g,' ').trim().slice(0,120):'(hidden)'}`);
  M('ميدول rows + strip', r12); await shotN('77-12-midol');
  atk(11, 'no row in the sale search is named «(عرض)» while the strip says no offers: the strip tells the truth and the name does not claim an offer', r12.rows.length >= 1 && !r12.rows.some(t => /\(عرض\)/.test(t)) && /مفيش عروض/.test(r12.strip), JSON.stringify(r12));
  await page.keyboard.press('Control+A'); await page.keyboard.press('Delete'); await page.keyboard.press('Escape'); await sleep(500);
  /* ---- 2: strip fully visible with 3 offers + a customer with points; stamp on every screen ---- */
  const offs = [{ id: 'o1', type: 'pct', pct: 10, active: true, name: 'خصم المسكنات', items: [], categories: ['مسكنات'], from: '', to: '2027-12-31' }, { id: 'o2', type: 'bxgy', buy: 2, get: 1, active: true, name: 'اشتري 2 وخد 1 على الفيتامينات', items: [], categories: ['فيتامينات'], from: '', to: '2027-12-31' }, { id: 'o3', type: 'pct', pct: 15, active: true, name: 'خصم الألبان والرضع', items: [], categories: ['رضع'], from: '', to: '2027-11-30' }];
  await ev(`localStorage.setItem('nova-rx-offers-v1', JSON.stringify({offers:arg,coupons:[]})); return 1`, offs);
  await ev(`window.novaCustomerPicker.attach({id:'R77-C1',name:'ليلى حسن',phone:'01099887766',tier:'جديد',points:120,visits:3,pastInvoices:[]}); return 1`); await sleep(1800);
  { /* one real sale so the customer has real points */
    await page.locator('#mainSearchInput').click(); await page.keyboard.type('بانادول ادفانس 24', { delay: 30 }); await sleep(1400); await page.locator('#suggestionsBox .suggestion-item').first().click(); await sleep(900);
    const n0 = await ev('return window.novaSales.list().length');
    for (let t = 0; t < 4; t++) { const c = page.locator('#nxP_cash'); await c.click(); await sleep(150); await page.keyboard.press('Control+A'); await page.keyboard.type('500', { delay: 20 }); await sleep(350); if ((await page.locator('#btnCheckout').getAttribute('aria-disabled')) !== 'true') break; }
    await page.locator('#btnCheckout').click({ timeout: 8000 }); await page.waitForFunction(n => window.novaSales.list().length > n, n0, { timeout: 8000 }); await sleep(1500);
    await page.keyboard.press('Escape'); await ev(`window.novaCustomerPicker.attach({id:'R77-C1',name:'ليلى حسن',phone:'01099887766',tier:'جديد',points:120,visits:3,pastInvoices:[]}); return 1`); await sleep(2500);
  }
  const stripM = await ev(`const h=document.getElementById('nxHome'); if(!h||h.hidden) return null; const r=h.getBoundingClientRect(); const hits=[]; document.querySelectorAll('.pos-root button,.pos-root input,.pos-root select,#nxSaleBar *').forEach(e=>{ if(h.contains(e)) return; const q=e.getBoundingClientRect(); if(q.width>0&&q.height>0&&!(r.right<=q.left||r.left>=q.right||r.bottom<=q.top||r.top>=q.bottom)) hits.push((e.id||e.tagName)+':'+(e.textContent||'').trim().slice(0,10)) }); const kids=[...h.children].map(c=>{const q=c.getBoundingClientRect(); return {t:c.textContent.replace(/\\s+/g,' ').trim().slice(0,60), clipped:q.bottom>innerHeight+0.5||q.top<0||c.scrollWidth>c.clientWidth+1}}); return {top:Math.round(r.top), bottom:Math.round(r.bottom), vh:innerHeight, hits, kids, cls:h.className}`);
  M('strip with 3 offers + customer with points', stripM); await shotN('77-2-strip-full');
  atk(1, 'strip (3 offers + customer with points) is fully inside the screen (bottom ≤ viewport), nothing in it clipped, it covers no control', stripM && stripM.bottom <= stripM.vh && stripM.kids.every(k => !k.clipped) && stripM.hits.length === 0, JSON.stringify(stripM));
  const stamp = async pg => { const x = await ev(`const s=document.getElementById('nxBuild'); if(!s) return {has:false}; const r=s.getBoundingClientRect(); const cs=getComputedStyle(s); const hits=[]; document.querySelectorAll('button,input,select,a,[role=button]').forEach(e=>{ if(s.contains(e)) return; const q=e.getBoundingClientRect(); if(q.width>0&&q.height>0&&q.bottom>0&&q.top<innerHeight&&!(r.right<=q.left||r.left>=q.right||r.bottom<=q.top||r.top>=q.bottom)){ const top=document.elementFromPoint(q.left+q.width/2,q.top+q.height/2); if(top!==e&&!e.contains(top)) return; hits.push((e.id||e.tagName)+':'+(e.textContent||'').trim().slice(0,12)) }}); return {has:true, vis:cs.display!=='none'&&cs.visibility!=='hidden'&&r.width>0&&r.bottom<=innerHeight&&r.top>=0, txt:s.textContent.trim(), rect:[Math.round(r.left),Math.round(r.top),Math.round(r.width),Math.round(r.height)], hits}`); return [pg, x]; };
  const res = [];
  for (const pg of ['البيع', 'الوردية', 'المخزون', 'الطلبيات', 'الحسابات', 'التوصيل', 'واتساب']) {
    const L = page.locator('.nova-nav-row').getByText(pg, { exact: true }).first(); if (!(await L.count())) { M('no nav tab', pg); continue; }
    await L.click().catch(() => {}); await sleep(1700); res.push(await stamp(pg)); await shotN('77-2-stamp-' + pg);
  }
  await ev(`window.novaTools.open('novaShelfLabels'); return 1`); await sleep(1500); res.push(await stamp('labels')); await shotN('77-2-stamp-labels');
  M('stamp per screen', res.map(r => [r[0], r[1].vis, r[1].txt, r[1].rect, r[1].hits]));
  atk(1, 'build stamp «نسخة fb77r1218» is visible on EVERY screen incl. sale (sale, stock, orders, delivery, accounts, purchases, labels)', res.length >= 6 && res.every(r => r[1].has && r[1].vis && /fb77r1218/.test(r[1].txt)), JSON.stringify(res.map(r => [r[0], r[1].vis, r[1].txt])));
  atk(1, 'the stamp covers no control on any screen', res.every(r => r[1].hits.length === 0), JSON.stringify(res.filter(r => r[1].hits.length).map(r => [r[0], r[1].hits])));
  await ev(`localStorage.removeItem('nova-rx-offers-v1'); return 1`);
  await page.keyboard.press('Escape'); await sleep(300); await page.locator('#novaSaleApproval [data-sa-close],#novaSaleApproval [data-sa-cancel]').first().click({ timeout: 1500 }).catch(() => {});
  await page.locator('[data-page="sale"]').first().click({ timeout: 4000 }).catch(() => {}); await sleep(800);
}
console.log('console errors:', JSON.stringify(errors.slice(0, 3)));
const bad = A.flat().filter(x => !x).length; console.log(bad ? `FAIL ${bad}` : 'ALL PASS ' + A.flat().length); await browser.close(); process.exit(bad ? 1 : 0);
