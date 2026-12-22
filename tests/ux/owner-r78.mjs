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
if (run(1)) { /* ---- R78 items 1,2,3,5,10: one order, one counter, honest rows, one duplicate number, one availability ---- */
  const nz = s => { const m = /\sر\d{1,3}(?!\d)/.exec(String(s || '')); return m ? m[0].trim() : String(s || '').replace(/[\s().]/g, '').replace(/مجم|مج/g, '').replace(/ة/g, 'ه').replace(/[إأآ]/g, 'ا').slice(0, 9); };
  const injectBig = () => ev(`const P=window.NOVA_DEMO.products; if(!P.some(p=>p.id==='r78-big-0')){ for(let i=0;i<150;i++){ P.push({id:'r78-big-'+i, barcode:'62299788'+String(1000+i), name:'باراسيتامول '+(['500','1000','250','650'][i%4])+' مجم '+(10+i%7)+' قرص '+['اكسترا','فورت','','بلس','كيد'][i%5]+' ر'+i, price: 10+((i*7)%53), generic:'Paracetamol', strength:(['500','1000','250','650'][i%4])+' مجم', pack:(10+i%7)+' قرص'}); } try{window.novaSearch.rebuild()}catch(e){} } return P.length`);
  const sale = async q => { await page.locator('[data-page="sale"]').first().click(); await sleep(900); await page.locator('#mainSearchInput').click(); await page.keyboard.press('Control+A'); await page.keyboard.press('Delete'); await page.keyboard.type(q, { delay: 28 }); await sleep(1700);
    return ev(`const b=document.getElementById('suggestionsBox'); const kids=[...b.children]; const rows=kids.filter(c=>c.classList&&c.classList.contains('suggestion-item')&&!c.closest('.nx-sub2')); const sf=kids.findIndex(c=>c.classList&&c.classList.contains('nx-gh-sub')); const heads=kids.filter(c=>c.classList&&c.classList.contains('nx-gh')).map(c=>c.textContent.replace(/\\s+/g,' ').trim()); const list=rows.filter((c,i)=>sf<0||kids.indexOf(c)<sf).map(c=>({t:(c.querySelector('.sugg-primary')||c).textContent.replace(/\\s+/g,' ').trim(), b:((c.querySelector('.sugg-tag')||{}).textContent||'').trim(), noing:!!c.querySelector('[data-nx-flag=noing]'), off:!!c.querySelector('[data-ra=subs-off]'), offDis:!!c.querySelector('[data-ra=subs-off][disabled]')})); return {rows:list,heads}`); };
  const stock = async q => { await ensureStock(); await typeQ(q); await sleep(1200);
    return ev(`const rows=[...document.querySelectorAll('#novaRows tr')].filter(t=>!t.classList.contains('nx-sec')).map(t=>({t:t.cells[0].textContent.replace(/\\s+/g,' ').trim(), b:([...t.cells].map(c=>c.textContent.replace(/\\s+/g,'')).find((x,i)=>i>0&&/^\\d{6,}$/.test(x))||''), noing:!!t.querySelector('.nx-noing'), offDis:!!t.querySelector('.nx-alt-off[disabled]'), hid:(t.querySelector('.nx-hid:not(.nx-noing)')||{}).textContent||''})); const sc=document.getElementById('nxScope'); return {rows, scope: sc?sc.textContent.replace(/\\s+/g,' ').trim():''}`); };
  await injectBig();
  const cmp = async (q, tag) => { const a = await sale(q); const b = await stock(q); const sN = a.rows.map(r => r.b), tN = b.rows.filter(r => !/منتهي|مكررة/.test(r.hid)).map(r => r.b); const same = sN.length === tN.length && sN.every((n, i) => n === tN[i]); return { a, b, sN, tN, same, tag }; };
  for (const q of ['باراسيتامول 500 مجم', 'paracetamol', 'باراسيتامول']) {
    const r = await cmp(q); M('order ' + q, JSON.stringify({ sale: r.a.rows.length, stock: r.b.rows.length, same: r.same })); if (!r.same) M('DIFF ' + q, JSON.stringify([r.sN.slice(0, 14), r.tN.slice(0, 14)]));
    atk(0, '«' + q + '» (150 extra fuzzy matches in the catalogue): the SAME rows in the SAME order, sale vs stock (' + r.a.rows.length + ' rows)', r.same && r.a.rows.length > 0, JSON.stringify([r.sN.slice(0, 10), r.tN.slice(0, 10)]));
    if (q === 'باراسيتامول 500 مجم') {
      M('sale head', r.a.heads); M('stock scope', r.b.scope);
      const sm = /\((\d+) صنف بتركيز تاني أو غير مسجّل مخفي\)/.exec(r.a.heads.join(' ')), tm = /\((\d+) صنف بتركيز تاني أو غير مسجّل مخفي\)/.exec(r.b.scope);
      atk(1, 'the hidden-by-strength counter has the SAME number and wording in sale and stock: sale ' + (sm && sm[1]) + ' / stock ' + (tm && tm[1]), !!sm && !!tm && sm[1] === tm[1]);
    }
    if (q === 'paracetamol') { const i5 = r.a.rows.findIndex(x => /500/.test(x.t)), i1 = r.a.rows.findIndex(x => /1000/.test(x.t)), j5 = r.b.rows.findIndex(x => /500/.test(x.t)), j1 = r.b.rows.findIndex(x => /1000/.test(x.t)); atk(0, 'paracetamol: 500 comes before 1000 in BOTH screens (sale ' + i5 + '<' + i1 + ', stock ' + j5 + '<' + j1 + ')', i5 >= 0 && i1 >= 0 && i5 < i1 && j5 >= 0 && j1 >= 0 && j5 < j1); }
  }
  /* 2: سيتال heading explains 7 + 2 */
  const sc = await sale('سيتال'); const stc = await stock('سيتال'); M('سيتال heads', sc.heads); M('سيتال scope', stc.scope);
  atk(1, '«سيتال»: the sale heading itself explains «7 + 2 مادة مختلفة (الإجمالي 9)» and the stock scope line says the same split', /7 صنف \+ 2 مادة مختلفة.*9/.test(sc.heads.join(' ')) && /منها 2 مادة مختلفة/.test(stc.scope), JSON.stringify([sc.heads, stc.scope]));
  /* 3: rows without a recorded ingredient */
  const pm = await sale('بانادول ميجرين'); const pms = await stock('بانادول ميجرين'); M('migraine sale', JSON.stringify(pm.rows.slice(0, 3))); M('migraine stock', JSON.stringify(pms.rows.slice(0, 3)));
  atk(2, 'sale: every row with no recorded ingredient says «المادة الفعالة غير مسجّلة — راجعها قبل البيع» ON the row with a visible DISABLED «بدائل» (' + pm.rows.filter(r => r.noing).length + ' of ' + pm.rows.length + ')', pm.rows.length > 0 && pm.rows.every(r => r.noing && r.offDis), JSON.stringify(pm.rows));
  atk(2, 'stock: the same rows carry the same mark and a disabled «بدائل — غير متاحة»', pms.rows.length > 0 && pms.rows.every(r => r.noing && r.offDis), JSON.stringify(pms.rows));
  const sit = await sale('سيتال'); const sti = await stock('سيتال'); const withIng = sit.rows.filter(r => !r.noing), tw = sti.rows.filter(r => !r.noing);
  atk(2, 'rows WITH an ingredient (سيتال) keep their working «بدائل» (no disabled button, no mark)', withIng.length > 0 && withIng.every(r => !r.off) && tw.length > 0 && tw.every(r => !r.offDis), JSON.stringify([withIng.length, tw.length]));
  /* 5: duplicates number */
  await ensureStock(); await typeQ(''); await sleep(1200);
  const dupN = () => ev(`const b=document.getElementById('nxDupBadge'); const m=document.getElementById('nxMgDup'); const inv=document.querySelector('.nova-inv-more>summary .inv-n'); return {badge:b?(b.querySelector('b')||{}).textContent:null, mg:m?(m.textContent.match(/\\((\\d+)\\)/)||[])[1]:null, inv:inv?inv.textContent:null}`);
  const d0 = await dupN(); await typeQ('باراسيتامول'); await sleep(1300); const d1 = await dupN(); await typeQ(''); await sleep(1300); const d2 = await dupN();
  M('dup numbers', JSON.stringify([d0, d1, d2]));
  atk(4, 'the possible-duplicates number never changes with a search and back: ' + JSON.stringify([d0.badge, d1.badge, d2.badge]), d0.badge != null && d0.badge === d1.badge && d1.badge === d2.badge);
  const dlg = await ev(`const f=window.novaStockTools&&window.novaStockTools.dupGroups; return f?f().length:null`);
  atk(4, 'the badge equals the groups in the review window (' + dlg + ')', String(dlg) === String(d0.badge));
}
if (run(2)) { /* ---- R78 item 4: ONE count behind header tiles, tabs and cards; compact blind cards ---- */
  const fix = async extra => { await ev(`const now=Date.now(); const mk=(i,st,mins,name,addr,col,drv,x)=>Object.assign({id:'LJ-R78'+i,invoiceId:'inv-r78-'+i,invoiceNo:'S-9200'+i,customer:name,phone:'0100000000'+i,address:addr,fee:15,total:col+15,collect:col,pay:[{m:'cod',a:col}],driverId:drv?'D-R78':'',driverName:drv?'سامي طيار':'',status:st,at:now-mins*60000,outAt:st==='out'?now-mins*60000+60000:0,got:0,log:[]},x||{}); const jobs=[mk(1,'waiting',5,'منى فتحي','12 شارع النصر',120),mk(2,'waiting',70,'ليلى حسن','5 ش الجامعة',85.5),mk(3,'out',20,'أحمد سعيد','برج الأمل',240,1),mk(4,'out',95,'هبة مصطفى','عمارة 7 المعادي',60,1),mk(5,'delivered',30,'خالد عمر','ش 9 الرحاب',310,1,{doneAt:now-20*60000}),mk(6,'delivered',3000,'نورا علي','المنيل',45,1,{at:now-3000*60000,doneAt:now-2900*60000})${extra?',mk(7,"out",15,"سمر جمال","الهرم",150,1,{got:50}),mk(8,"failed",200,"عمرو حسن","فيصل",99,1,{retN:1}),mk(9,"out",25,"رنا ماهر","الزمالك",70,1,{retN:1})':''}]; localStorage.setItem('nova-rx-dlv-local-v1',JSON.stringify({drivers:[{id:'D-R78',name:'سامي طيار',local:true,synced:false}],jobs,ledger:[]})); return jobs.length`); };
  const read = () => ev(`const k={}; document.querySelectorAll('.dlv-kpi').forEach(e=>{k[e.querySelector('small').textContent.trim()]=e.querySelector('b').textContent.trim()}); const chips={}; document.querySelectorAll('.dlv-f').forEach(c=>{chips[c.getAttribute('data-dlv-filter')]=c.querySelector('em').textContent.trim()}); const cards=[...document.querySelectorAll('.dlv-job')].filter(c=>c.getBoundingClientRect().height>0).map(c=>({st:c.getAttribute('data-st'), txt:c.innerText.replace(/\\s+/g,' ').trim(), h:Math.round(c.getBoundingClientRect().height), w:Math.round(c.getBoundingClientRect().width)})); return {k, chips, cards, blind:document.getElementById('novaDlvView').classList.contains('nx-dlv-blind')}`);
  const pairs = [['النهارده', 'today'], ['جاهز', 'ready'], ['مع الطيار', 'out'], ['اتسلّم', 'delivered'], ['متأخر', 'late'], ['محتاج يرجع', 'failed']];
  const check = async (label, extra, blindExpected) => {
    await fix(extra); await page.locator('[data-page="sale"]').first().click(); await sleep(700); await page.locator('#novaDlvTab').click(); await sleep(2600);
    const r = await read(); M(label + ' tiles', r.k); M(label + ' chips', r.chips);
    const bad = pairs.filter(([a, c]) => String(r.k[a]) !== String(r.chips[c]));
    atk(3, label + ': header tiles and tabs agree — ALL SIX tiles have their own tab (النهارده / جاهز / مع الطيار / اتسلّم / متأخر / محتاج يرجع), tiles ' + JSON.stringify(pairs.map(([a]) => r.k[a])) + ' tabs ' + JSON.stringify(pairs.map(([, c]) => r.chips[c])), bad.length === 0 && r.blind === blindExpected, JSON.stringify([r.k, r.chips, bad]));
    const res = {}; for (const f of ['open', 'ready', 'out', 'failed', 'delivered', 'late', 'today', 'all']) { const el = page.locator('.dlv-f[data-dlv-filter="' + f + '"]'); if (!(await el.count())) continue; await el.click(); await sleep(800); const rr = await read(); res[f] = [rr.chips[f], rr.cards.length]; }
    M(label + ' chip vs cards', res);
    atk(3, label + ': every tab number equals the cards it lists', Object.keys(res).every(f => Number(res[f][0]) === res[f][1]), JSON.stringify(res));
    await page.locator('.dlv-f[data-dlv-filter="open"]').click(); await sleep(500); return r;
  };
  for (const extra of [false, true]) {
    const r0 = await check('blind ' + (extra ? 'S2' : 'S1'), extra, true);
    if (!extra) { await shotN('77-2-delivery-blind'); const rr = await read(); atk(3, 'blind cards are compact: one row each (≤ 64px high) and still say why the details are hidden', rr.cards.length > 0 && rr.cards.every(c => c.h <= 64 && /بتظهر بعد اعتماد/.test(c.txt)), JSON.stringify(rr.cards.map(c => [c.h, c.w]))); }
  }
  await page.locator('#nxDlvUnlock button').click(); await sleep(1200); await approve('هاني'); await sleep(2500);
  for (const extra of [true, false]) { const r1 = await check('approved ' + (extra ? 'S2' : 'S1'), extra, false); if (extra) { await shotN('77-2-delivery-approved'); atk(3, 'approved cards show customer, address and amount to collect', r1.cards.length > 0 && r1.cards.every(c => /(\d)/.test(c.txt) && c.h <= 170), JSON.stringify(r1.cards.map(c => [c.h, c.txt.slice(0, 50)]))); } }
  await fix(true); await page.locator('[data-page="sale"]').first().click(); await sleep(700); await page.locator('#novaDlvTab').click(); await sleep(2600);
  const hs = {}, rets = {}; for (const f of ['open', 'out', 'failed', 'all']) { await page.locator('.dlv-f[data-dlv-filter="' + f + '"]').click(); await sleep(800); const o = await ev(`const h=document.querySelector('#nxDlvLoc .nx-ld-h'); const rr=[...document.querySelectorAll('#nxDlvLoc [data-nx-ret]')].length; const rows=[...document.querySelectorAll('#nxDlvLoc .dlv-job')].length; return {h:h?h.textContent.replace(/\\s+/g,' ').trim():'', rr, rows, foot:(document.querySelector('.dlv-main > .dlv-empty')||{}).textContent||''}`); hs[f] = o.h; rets[f] = o.rr; if (f === 'all') M('title/foot', JSON.stringify(o)); }
  M('titles per tab', hs); M('return badges per tab', rets);
  const Ns = Object.values(hs).map(h => (/من (\d+) على الجهاز/.exec(h) || [])[1]);
  atk(3, 'the list title names its basis and the device total is the SAME in every tab: ' + JSON.stringify(Ns), Ns.length === 4 && Ns.every(n => n && n === Ns[0]) && Ns[0] === '9', JSON.stringify(hs));
  atk(3, 'rows that need to return carry the mark «محتاج يرجع» in «الكل» and «المفتوحة» too (' + rets.all + ' / ' + rets.open + ' / ' + rets.failed + ')', rets.all >= 3 && rets.all === rets.failed && rets.open === rets.failed, JSON.stringify(rets));
  await ev(`localStorage.removeItem('nova-rx-dlv-local-v1'); return 1`);
}
if (run(3)) { /* ---- R78 items 4(undo), 6 (alt button/panel), 8 (strip vs toast/rows), 11 (receipt after undo), 12 (honest small things) ---- */
  const typeSale = async q => { await page.locator('#mainSearchInput').click(); await page.keyboard.press('Control+A'); await page.keyboard.press('Delete'); await page.keyboard.type(q, { delay: 30 }); await sleep(1500); };
  await page.locator('[data-page="sale"]').first().click(); await sleep(1500); await page.keyboard.press('Escape'); await sleep(300);
  /* 6: alt button size + panel heading */
  await typeSale('سيتال');
  const alt = await ev(`const bs=[...document.querySelectorAll('#suggestionsBox .nx-ra[data-ra=subs]')].map(b=>{const r=b.getBoundingClientRect();return {w:Math.round(r.width),h:Math.round(r.height)}}); return bs`);
  M('sale «بدائل» buttons (w×h)', alt.slice(0, 6));
  atk(5, 'sale: every «بدائل» button is at least 44×44 (' + alt.length + ' buttons, smallest ' + Math.min(...alt.map(b => b.w)) + '×' + Math.min(...alt.map(b => b.h)) + ')', alt.length > 0 && alt.every(b => b.w >= 44 && b.h >= 44), JSON.stringify(alt));
  await page.locator('#suggestionsBox .nx-ra[data-ra=subs]').first().click(); await sleep(1200);
  const hd = await ev(`const b=document.getElementById('suggestionsBox'); const h=b.querySelector('.nx-gh-sub'); if(!h) return null; const r=h.getBoundingClientRect(), br=b.getBoundingClientRect(); return {txt:h.textContent.replace(/\\s+/g,' ').trim().slice(0,80), top:Math.round(r.top), bottom:Math.round(r.bottom), boxTop:Math.round(br.top), boxBottom:Math.round(br.bottom), clipW:h.scrollWidth>h.clientWidth+1, h:Math.round(r.height)}`);
  M('sale substitutes heading', hd); await shotN('78-6-panel');
  atk(5, 'the substitutes heading is fully inside the list box (not cut at its edge) and its text is not truncated', !!hd && hd.top >= hd.boxTop - 1 && hd.bottom <= hd.boxBottom + 1 && !hd.clipW && hd.h >= 24, JSON.stringify(hd));
  await page.keyboard.press('Escape'); await sleep(300);
  /* 12: spacing + clash + maker */
  await typeSale('سيتالو');
  const sp = await ev(`const t=[...document.querySelectorAll('#suggestionsBox .suggestion-item .sugg-primary')].map(e=>e.textContent.replace(/\\s+/g,' ').trim()); const cl=[...document.querySelectorAll('#suggestionsBox .suggestion-item')].map(e=>e.classList.contains('nx-clash')); return {t,cl}`);
  M('«سيتالو» rows', sp.t); 
  atk(11, 'the strength pair «سيتالو 20 مجم / 40 مجم»: BOTH rows carry the yellow clash mark ' + JSON.stringify(sp.cl), sp.cl.length === 2 && sp.cl.every(Boolean), JSON.stringify(sp));
  atk(11, 'strengths are written with a space («20 مج / 40 مج» style, no «20مج» glued): ' + JSON.stringify(sp.t.slice(0, 2)), sp.t.length >= 1 && sp.t.every(x => !/\d(مج|مجم|حبة|قرص)/.test(x)), JSON.stringify(sp.t));
  await typeSale('باراسيتامول 500');
  const cm = await ev(`const rows=[...document.querySelectorAll('#suggestionsBox .suggestion-item')].map(e=>({n:(e.querySelector('.sugg-primary')||e).textContent.replace(/\\s+/g,' ').trim().slice(0,30), clash:e.classList.contains('nx-clash'), flag:!!e.querySelector('[data-nx-flag=clash]')})); return rows`);
  const fam = {}; cm.forEach(r => { const k = r.n.split(/[A-Za-z(]/)[0].replace(/[\d.]+\s*(مجم|مج|ملجم|حبة|حبه|قرص|ق)?/g, ' ').replace(/\s+/g, ' ').trim(); (fam[k] = fam[k] || []).push(r); });
  const half = Object.values(fam).filter(g => g.length > 1 && g.some(r => r.clash) && !g.every(r => r.clash));
  M('clash groups', JSON.stringify(Object.entries(fam).filter(([k, g]) => g.length > 1).map(([k, g]) => [k, g.map(r => r.clash)])));
  atk(11, 'strength-clash marking is on EVERY row of a clashing pair (no pair with only one row marked): half-marked groups ' + half.length, half.length === 0, JSON.stringify(half));
  M('unmarked in big clash group', JSON.stringify(cm.filter(r => !r.clash).map(r => r.n)));
  const mk = await ev(`const P=window.NOVA_DEMO.products; return P.filter(p=>/معاينة/.test(p.name)).map(p=>p.manufacturer||p.company||p.maker||'')`);
  atk(11, 'the preview items\' maker name does not say «عرض»: ' + JSON.stringify(mk), mk.length > 0 && mk.every(m => !/عرض/.test(m)), JSON.stringify(mk));
  /* 11 + 4: two sales; undo the second inside 20 s (no approval); the receipt button goes back to the first */
  const dlgOff = () => ev(`const d=document.getElementById('novaInvoiceActionDialog'); if(!d) return 0; const b=[...d.querySelectorAll('button')].find(x=>/تأكيد|مسح|نعم|حذف|تفريغ|موافق/.test(x.textContent)); if(b) b.click(); else d.remove(); return 1`);
  const makeSale = async q => { await dlgOff(); await sleep(300); await dlgOff(); await typeSale(q); await page.locator('#suggestionsBox .suggestion-item .sugg-primary').first().click(); await sleep(900); const n0 = await ev('return window.novaSales.list().length'); for (let t = 0; t < 4; t++) { const c = page.locator('#nxP_cash'); await c.click(); await sleep(150); await page.keyboard.press('Control+A'); await page.keyboard.type('500', { delay: 20 }); await sleep(350); if ((await page.locator('#btnCheckout').getAttribute('aria-disabled')) !== 'true') break; } await page.locator('#btnCheckout').click({ timeout: 8000 }); await page.waitForFunction(n => window.novaSales.list().length > n, n0, { timeout: 8000 }); await sleep(900); return ev(`const c=document.getElementById('novaSaleDone'); return {no:(c.querySelector('.nsd-text small')||{}).textContent.trim()}`); };
  const rc = () => ev(`const b=document.getElementById('nxRcpt'); return b?((b.querySelector('.nx-rc-s')||{}).textContent||'').trim():null`);
  const A1 = await makeSale('بانادول ادفانس 24'); await sleep(1500); await page.keyboard.press('Escape'); await sleep(600);
  await ev(`const c=document.getElementById('novaSaleDone'); if(c) c.classList.remove('show'); return 1`); await sleep(500);
  const B1 = await makeSale('ميدول'); const rc0 = await rc(); M('sales A / B, receipt button after B', [A1.no, B1.no, rc0]);
  const ub = await ev(`const u=document.querySelector('#novaSaleDone [data-act=undo]'); if(!u) return null; const r=u.getBoundingClientRect(); return {x:r.left+r.width/2,y:r.top+r.height/2}`);
  const tU = Date.now(); await page.mouse.click(ub.x, ub.y); await sleep(1100);
  const needAp = await page.locator('#novaSaUser').isVisible().catch(() => false);
  M('toasts after undo click', await ev(`return [...document.querySelectorAll('#toastContainer .toast')].map(t=>t.textContent.trim().slice(0,80)).concat(['cart:'+window.novaCartLines().length, 'lc:'+JSON.stringify(window.__nxLastCart&&window.__nxLastCart.no)])`));
  const stB = await ev(`const s=window.novaSales.list().find(x=>String(x.number)===arg); return s?(window.novaSales.isCancelled(s.id)?'cancelled':'final'):'gone'`, B1.no);
  M('undo inside 20 s: approval dialog shown / sale state / seconds', [needAp, stB, (Date.now() - tU) / 1000]);
  atk(3, 'undo within the first 20 s needs NO approval (no dialog) and voids the sale', !needAp && stB === 'cancelled', JSON.stringify([needAp, stB]));
  await sleep(1800); const rc1 = await rc();
  M('receipt button after undo', rc1);
  atk(10, 'after the undo «إيصال آخر بيعة» goes back to the last STANDING sale (' + A1.no + '), not the voided ' + B1.no, rc1 === A1.no && rc1 !== B1.no, JSON.stringify([rc0, rc1, A1.no, B1.no]));
  /* after 20 s: approval */
  await page.keyboard.press('Escape'); await ev(`window.novaCartLines().length && 0; return 1`);
  const lines = await ev(`return window.novaCartLines().length`); if (lines) { await dlgOff(); await sleep(300); }
  const C1 = await makeSale('بانادول ادفانس 24');
  await ev(`const c=document.getElementById('novaSaleDone'); c.__sale=Object.assign({},c.__sale,{at:new Date(Date.now()-60000).toISOString()}); return 1`);
  const ub2 = await ev(`const u=document.querySelector('#novaSaleDone [data-act=undo]'); if(!u) return null; const r=u.getBoundingClientRect(); return {x:r.left+r.width/2,y:r.top+r.height/2}`);
  await page.mouse.click(ub2.x, ub2.y); await sleep(1100);
  const needAp2 = await page.locator('#novaSaUser').isVisible().catch(() => false);
  atk(3, 'an undo of a sale older than 20 s DOES ask for a manager approval', needAp2, String(needAp2));
  await page.keyboard.press('Escape'); await sleep(500);
  await ev(`const d=document.getElementById('novaInvoiceActionDialog'); if(d){ const b=[...d.querySelectorAll('button')].find(x=>/إلغاء|رجوع|لا|cancel/i.test(x.textContent)); if(b) b.click(); } return 1`); await sleep(500);
  await ev(`const d=document.getElementById('novaInvoiceActionDialog'); if(d) d.remove(); document.querySelectorAll('.nova-dialog-backdrop,#novaInvoiceActionBackdrop').forEach(e=>e.remove()); return 1`); await sleep(300);
  /* 8: strip vs toast, strip vs stock rows / labels */
  await ev(`const c=document.getElementById('novaSaleDone'); if(c) c.classList.remove('show'); return 1`);
  await page.locator('[data-page="sale"]').first().click(); await sleep(1500);
  await ev(`window.showToast('تم حذف الصنف من الفاتورة — تراجع'); return 1`); await sleep(900);
  const ov = await ev(`const h=document.getElementById('nxHome'), t=document.getElementById('toastContainer'); if(!h||h.hidden||!t) return {h:!!h&&!h.hidden}; const a=h.getBoundingClientRect(); const out=[]; [...t.children].forEach(c=>{const b=c.getBoundingClientRect(); if(b.width>0&&!(b.right<=a.left||b.left>=a.right||b.bottom<=a.top||b.top>=a.bottom)) out.push(c.textContent.slice(0,20))}); return {strip:[Math.round(a.left),Math.round(a.top),Math.round(a.right),Math.round(a.bottom)], toasts:t.children.length, over:out}`);
  M('toast vs strip', ov); await shotN('78-8-toast');
  atk(7, 'a toast never covers the strip (strip ' + JSON.stringify(ov.strip) + ', toasts ' + ov.toasts + ', overlapping ' + (ov.over || []).length + ')', ov.h !== false && ov.toasts > 0 && (ov.over || []).length === 0, JSON.stringify(ov));
  await sleep(600); await ensureStock(); await sleep(1200);
  const sh1 = await ev(`const h=document.getElementById('nxHome'); return !h||h.hidden||h.getBoundingClientRect().width===0`);
  await ev(`window.novaTools.open('novaShelfLabels'); return 1`); await sleep(1500);
  const sh2 = await ev(`const h=document.getElementById('nxHome'); return !h||h.hidden||h.getBoundingClientRect().width===0`);
  M('strip state on stock/labels', await ev(`const h=document.getElementById('nxHome'); const r=h&&h.getBoundingClientRect(); return JSON.stringify({hidden:h&&h.hidden, disp:h&&getComputedStyle(h).display, rect:r&&[Math.round(r.left),Math.round(r.top),Math.round(r.width),Math.round(r.height)], rows:!!document.getElementById('novaRows')&&document.getElementById('novaRows').getBoundingClientRect().width>0, lab:!!document.getElementById('novaShelfLabels')&&document.getElementById('novaShelfLabels').getBoundingClientRect().width>0, ap:window.activePage})`)); M('strip show-conditions', await ev(`const q=id=>document.getElementById(id); const pgv=q('novaPageView'); return JSON.stringify({tc:!!document.querySelector('.pos-root .table-container'), tb:!!q('invoiceTableBody'), bar:!!q('nxSaleBar'), act:document.body.dataset.activePage, barRects:q('nxSaleBar')&&q('nxSaleBar').getClientRects().length, pgvRects:pgv&&pgv.getClientRects().length, pur:document.documentElement.classList.contains('nova-pur-open'), modal:!!document.querySelector('.modal.active,#novaSaleApproval,#nxStripReg:not([hidden])'), modalEl:(document.querySelector('.modal.active,#novaSaleApproval,#nxStripReg:not([hidden])')||{}).id, labRects:q('novaShelfLabels')&&q('novaShelfLabels').getClientRects().length, rowsRects:q('novaRows')&&q('novaRows').getClientRects().length})`)); await shotN('78-8-labels');
  atk(7, 'the strip is not on the stock rows screen and not on the labels screen', sh1 && sh2, JSON.stringify([sh1, sh2]));
}
if (run(4)) { /* ---- R78 items 7 (stock header), 9 (labels set), 10 (more-results line) ---- */
  const hdr = () => ev(`const tbl=document.querySelector('#novaRows').closest('table'); const top=tbl.getBoundingClientRect().top; const els=[...document.querySelectorAll('#novaPageView button, #novaPageView input, #novaPageView select, #novaPageView summary, #novaPageView a')].filter(e=>{const r=e.getBoundingClientRect(), cs=getComputedStyle(e); return r.width>0&&r.height>0&&r.bottom<=top+2&&r.top>40&&cs.visibility!=='hidden'}); const ys=els.map(e=>Math.round(e.getBoundingClientRect().top)).sort((a,b)=>a-b); const rows=[]; ys.forEach(y=>{ if(!rows.length||y-rows[rows.length-1]>=24) rows.push(y) }); return {top:Math.round(top), controls:els.length, rows:rows.length, rowYs:rows, minH:Math.min(...els.map(e=>Math.round(e.getBoundingClientRect().height)))}`);
  await ensureStock(); await sleep(1500);
  const h0 = await hdr(); M('stock header (default view)', h0); await shotN('78-7-header');
  atk(6, 'stock header: the table starts at ' + h0.top + 'px (before this round: ' + (W >= 1800 ? 410 : '~') + ' at 1920), ' + h0.controls + ' visible controls (was 26), ' + h0.rows + ' rows', h0.top <= (W >= 1800 ? 330 : 400), JSON.stringify(h0));
  const ovl = () => ev(`const tbl=document.querySelector('#novaRows').closest('table'); const top=tbl.getBoundingClientRect().top; const sel='#novaPageView button,#novaPageView input,#novaPageView select,#novaPageView h1,#novaPageView #nxScope,#novaPageView #nxStockKnown,#novaPageView #nxPD,#novaPageView #nxK .nx-k1,#novaPageView #nxK>*'; const els=[...document.querySelectorAll(sel)].filter(e=>{const r=e.getBoundingClientRect(), cs=getComputedStyle(e); return r.width>2&&r.height>2&&r.bottom<=top+2&&r.top>36&&cs.visibility!=='hidden'&&cs.display!=='none'}); const bad=[]; for(let i=0;i<els.length;i++)for(let j=i+1;j<els.length;j++){const a=els[i],b=els[j]; if(a.contains(b)||b.contains(a)) continue; const p=a.getBoundingClientRect(),q=b.getBoundingClientRect(); const w=Math.min(p.right,q.right)-Math.max(p.left,q.left), h=Math.min(p.bottom,q.bottom)-Math.max(p.top,q.top); if(w>3&&h>3) bad.push((a.id||a.className||a.tagName).toString().slice(0,20)+'×'+(b.id||b.className||b.tagName).toString().slice(0,20)+' '+Math.round(w)+'x'+Math.round(h));} const vis=els.filter(e=>{const r=e.getBoundingClientRect(); return r.right>innerWidth+1||r.left<-1}).map(e=>(e.id||e.className).toString().slice(0,20)); return {n:els.length,bad,off:vis}`);
  const o0 = await ovl(); M('header overlaps / off-screen (panel closed)', o0);
  atk(6, 'stock header: no control, title or text line above the table overlaps another (' + o0.n + ' items checked) and none runs off the screen', o0.bad.length === 0 && o0.off.length === 0, JSON.stringify(o0));
  /* every function is still reachable */
  const fb = page.locator('#nxFilBtn'); atk(6, 'the «فلاتر وتقارير» button exists and its panel is closed by default', (await fb.count()) === 1 && (await fb.getAttribute('aria-expanded')) === 'false', await fb.getAttribute('aria-expanded'));
  await fb.click(); await sleep(500); const h1 = await hdr(); const nx = await ev(`return [...document.querySelectorAll('#nxXPanel .nx-xc')].filter(e=>e.getBoundingClientRect().width>0).map(e=>e.getAttribute('data-xq'))`);
  M('panel open: filters visible', nx); M('header with panel open', h1); await shotN('78-7-panel');
  const o1 = await ovl(); atk(6, 'with the filters panel open there is still no overlap or off-screen control', o1.bad.length === 0 && o1.off.length === 0, JSON.stringify(o1));
  atk(6, 'opening the panel shows all 8 extra filters (expired, zero, under, stale, hz, miss, todo, nopack)', nx.length === 8, JSON.stringify(nx));
  await page.locator('#nxXPanel [data-xq="zero"]').click(); await sleep(1200);
  const st1 = await ev(`const b=document.getElementById('nxFilBtn'); const sc=document.getElementById('nxScope'); return {txt:b.textContent.trim(), exp:b.getAttribute('aria-expanded'), pressed:document.querySelector('#nxXPanel [data-xq=zero]').getAttribute('aria-pressed'), rows:document.querySelectorAll('#novaRows tr').length}`);
  M('filter «صفر رصيد» pressed', st1);
  atk(6, 'a pressed filter works, stays open and the button says one filter is on', st1.pressed === 'true' && /\(1\)/.test(st1.txt) && st1.exp === 'true', JSON.stringify(st1));
  await page.locator('#nxXPanel [data-xq="zero"]').click(); await sleep(900);
  await page.locator('#nxFilBtn').click(); await sleep(400);
  const cb = page.locator('#nxColsBtn'); await cb.click(); await sleep(400); const cm = await ev(`const m=document.getElementById('nxColsMenu'); return !m.hidden&&m.querySelectorAll('input').length`); await cb.click(); await sleep(300);
  atk(6, 'the columns menu and the expiry-actions button are still in the header row', cm > 0 && (await page.locator('#nxExpAct').isVisible()), String(cm));
  /* 9: labels */
  await ev(`window.novaTools.open('novaShelfLabels'); return 1`); await sleep(1600);
  const inp = page.locator('#novaShelfLabels .nsl-search-wrap input');
  const lab = async q => { await inp.click(); await page.keyboard.press('Control+A'); await page.keyboard.press('Delete'); await page.keyboard.type(q, { delay: 35 }); await sleep(1100); return ev(`const rs=[...document.querySelectorAll('#novaShelfLabels .nsl-result-btn')].map(b=>b.textContent.replace(/\\s+/g,' ').trim()); const c=document.getElementById('nslCount'); const oh=document.querySelector('#novaShelfLabels [data-nsl-other]'); return {n:rs.length, names:rs.map(t=>t.slice(0,40)), count:c?c.textContent.trim():'', other:oh?oh.textContent.trim():'', otherMarked:rs.filter(t=>/مادة مختلفة/.test(t)).length, gam:rs.filter(t=>/جامبير/.test(t)).length}`); };
  const L = await lab('سيتال'); M('labels: سيتال', L); await shotN('78-9-labels-cetal');
  atk(8, 'labels «سيتال»: the same 9 items as the sale / stock search (no «جامبيرسيتال»), سيتالو in its own marked section', L.n === 9 && L.gam === 0 && L.otherMarked === 2 && /مادة مختلفة/.test(L.other), JSON.stringify(L));
  const L2 = await lab('باراسيتامول 500'); M('labels: باراسيتامول 500', [L2.n, L2.count]);
  await ev(`window.novaShelfLabels.clear(); return 1`);
  /* 10: more-results line */
  await page.locator('[data-page="sale"]').first().click(); await sleep(1200);
  const typeSale = async q => { await page.locator('#mainSearchInput').click(); await page.keyboard.press('Control+A'); await page.keyboard.press('Delete'); await page.keyboard.type(q, { delay: 28 }); await sleep(1600); };
  const hint = () => ev(`const b=document.getElementById('suggestionsBox'); const h=b.querySelector('.nx-more-hint'); const items=b.querySelectorAll('.suggestion-item').length; return {items, txt:h?h.textContent.trim():null, shown:!!h&&getComputedStyle(h).display!=='none'&&h.getBoundingClientRect().height>0, scrollable:b.scrollHeight>b.clientHeight+2}`);
  await typeSale('باراسيتامول'); const k1 = await hint(); M('long list hint', k1);
  atk(9, 'a long list says WHAT it counts: «N صنف تاني تحت في القايمة دي ↓ مرّر»', k1.items > 10 && k1.shown && /\d+ صنف تاني تحت في القايمة دي/.test(k1.txt || ''), JSON.stringify(k1));
  await ev(`const b=document.getElementById('suggestionsBox'); b.scrollTop=b.scrollHeight; b.dispatchEvent(new Event('scroll')); return 1`); await sleep(600); const k2 = await hint();
  atk(9, 'scrolled to the very end the line disappears (nothing hidden any more)', !k2.shown, JSON.stringify(k2));
  await typeSale('ميدول'); const k3 = await hint(); atk(9, 'a short list (nothing below) shows no «more» line at all', !k3.shown, JSON.stringify(k3));
}
if (run(5)) { /* ---- R78: the 7-query table (catalogue as shipped) + item 5 availability ---- */
  const nz = s => { const m = /\sر\d{1,3}(?!\d)/.exec(String(s || '')); return m ? m[0].trim() : String(s || '').replace(/[\s().]/g, '').replace(/مجم|مج/g, '').replace(/ة/g, 'ه').replace(/[إأآ]/g, 'ا').slice(0, 9); };
  const injectBig = () => ev(`const P=window.NOVA_DEMO.products; if(!P.some(p=>p.id==='r78-big-0')){ for(let i=0;i<150;i++){ P.push({id:'r78-big-'+i, barcode:'62299788'+String(1000+i), name:'باراسيتامول '+(['500','1000','250','650'][i%4])+' مجم '+(10+i%7)+' قرص '+['اكسترا','فورت','','بلس','كيد'][i%5]+' ر'+i, price: 10+((i*7)%53), generic:'Paracetamol', strength:(['500','1000','250','650'][i%4])+' مجم', pack:(10+i%7)+' قرص'}); } try{window.novaSearch.rebuild()}catch(e){} } return P.length`);
  const sale = async q => { await page.locator('[data-page="sale"]').first().click(); await sleep(900); await page.locator('#mainSearchInput').click(); await page.keyboard.press('Control+A'); await page.keyboard.press('Delete'); await page.keyboard.type(q, { delay: 28 }); await sleep(1700);
    return ev(`const b=document.getElementById('suggestionsBox'); const kids=[...b.children]; const rows=kids.filter(c=>c.classList&&c.classList.contains('suggestion-item')&&!c.closest('.nx-sub2')); const sf=kids.findIndex(c=>c.classList&&c.classList.contains('nx-gh-sub')); const heads=kids.filter(c=>c.classList&&c.classList.contains('nx-gh')).map(c=>c.textContent.replace(/\\s+/g,' ').trim()); const list=rows.filter((c,i)=>sf<0||kids.indexOf(c)<sf).map(c=>({t:(c.querySelector('.sugg-primary')||c).textContent.replace(/\\s+/g,' ').trim(), b:((c.querySelector('.sugg-tag')||{}).textContent||'').trim(), noing:!!c.querySelector('[data-nx-flag=noing]'), off:!!c.querySelector('[data-ra=subs-off]'), offDis:!!c.querySelector('[data-ra=subs-off][disabled]')})); return {rows:list,heads}`); };
  const stock = async q => { await ensureStock(); await typeQ(q); await sleep(1200);
    return ev(`const rows=[...document.querySelectorAll('#novaRows tr')].filter(t=>!t.classList.contains('nx-sec')).map(t=>({t:t.cells[0].textContent.replace(/\\s+/g,' ').trim(), b:([...t.cells].map(c=>c.textContent.replace(/\\s+/g,'')).find((x,i)=>i>0&&/^\\d{6,}$/.test(x))||''), noing:!!t.querySelector('.nx-noing'), offDis:!!t.querySelector('.nx-alt-off[disabled]'), hid:(t.querySelector('.nx-hid:not(.nx-noing)')||{}).textContent||''})); const sc=document.getElementById('nxScope'); return {rows, scope: sc?sc.textContent.replace(/\\s+/g,' ').trim():''}`); };
  await injectBig();
  const cmp = async (q, tag) => { const a = await sale(q); const b = await stock(q); const sN = a.rows.map(r => r.b), tN = b.rows.filter(r => !/منتهي|مكررة/.test(r.hid)).map(r => r.b); const same = sN.length === tN.length && sN.every((n, i) => n === tN[i]); return { a, b, sN, tN, same, tag }; };
  const TB = [];
  for (const q of ['باراسيتامول', 'paracetamol', 'cetamol', 'cetal', 'panadol', 'ميدول', 'سيتال']) { const r = await cmp(q); TB.push([q, r.a.rows.length, r.b.rows.filter(x => !/منتهي|مكررة/.test(x.hid)).length, r.same ? 'نفس الترتيب حرفيًا' : 'مختلف']); if (!r.same) M('DIFF ' + q, JSON.stringify([r.sN.slice(0, 12), r.tN.slice(0, 12)])); }
  M('TABLE (query, sale rows, stock rows, order)', JSON.stringify(TB));
  atk(0, 'the 7 queries (catalogue as shipped): same order literally, sale vs stock: ' + TB.map(t => t[0] + '=' + (t[3][0] === 'ن' ? 'same' : 'DIFF')).join(', '), TB.every(t => t[3][0] === 'ن'), JSON.stringify(TB));
  /* Midol: sale «متوفر» vs the stock cell, with an expired lot added so the two bases differ */
  M('Midol lots added', await ev(`const P=window.NOVA_DEMO.products; const m=P.find(p=>/ميدول/.test(p.name)); if(!m) return 'no Midol'; const S=window.novaStock; const k=S.keyOf(m); const r1=S.addLot({key:k,name:m.name,lot:'LIVE-R78',expiry:'2027-06-30',qty:12,cost:5}); const r2=S.addLot({key:k,name:m.name,lot:'EXP-R78',expiry:'2026-08-01',qty:5,cost:5}); return JSON.stringify([r1&&r1.ok,r2&&r2.ok,r2&&r2.error])`));
  const ms = await sale('ميدول'); const mt = await stock('ميدول');
  const sAv = JSON.stringify(ms.rows[0] || null);
  M('Midol sale row', sAv); M('Midol stock rows', JSON.stringify(mt.rows.slice(0, 2)));
  const cell = await ev(`const t=[...document.querySelectorAll('#novaRows tr')].find(r=>/ميدول/.test(r.cells[0]&&r.cells[0].textContent)); if(!t) return null; return {txt:t.textContent.replace(/\\s+/g,' ').slice(0,300), split:(t.querySelector('.nx-stk-split')||{}).textContent||''}`);
  M('Midol stock cell', JSON.stringify(cell));
  const nums = (cell && cell.txt.match(/\d+(?:\.\d+)?/g)) || [];
  atk(4, 'Midol: the stock cell explains the difference to the sale «متوفر» (split note «متاح للبيع X · منتهي/مسحوب Y» present)', !!cell && /متاح للبيع [\d.]+ · منتهي\/مسحوب [\d.]+/.test(cell.split), JSON.stringify(cell));
}
console.log('console errors:', JSON.stringify(errors.slice(0, 3)));
const bad = A.flat().filter(x => !x).length; console.log(bad ? `FAIL ${bad}` : 'ALL PASS ' + A.flat().length); await browser.close(); process.exit(bad ? 1 : 0);
