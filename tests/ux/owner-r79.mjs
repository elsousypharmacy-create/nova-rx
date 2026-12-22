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
if (run(1)) { /* ---- R79 item 1: the promise of the stock (search «متوفر» → confirm → stock) ---- */
  const typeSale = async q => { await page.locator('#mainSearchInput').click(); await page.keyboard.press('Control+A'); await page.keyboard.press('Delete'); await page.keyboard.type(q, { delay: 30 }); await sleep(1500); };
  await ev(`const m=window.novaSearch.search('سيتامول',5).find(p=>/سيتامول 500/.test(p.name)); const S=window.novaStock; const k=S.keyOf(m); const r=S.addLot({key:k,name:m.name,lot:'R79-A',expiry:'2027-06-30',qty:2,cost:10}); return JSON.stringify([r&&r.ok,r&&r.error])`);
  await page.locator('[data-page="sale"]').first().click(); await sleep(1500); await page.keyboard.press('Escape'); await sleep(300);
  const avail = () => ev(`const r=document.querySelector('#suggestionsBox .suggestion-item'); return r?r.textContent.replace(/\\s+/g,' ').slice(0,200):''`);
  const bal = () => ev(`const m=window.novaSearch.search('سيتامول',5).find(p=>/سيتامول 500/.test(p.name)); const S=window.novaStock; const k=S.keyOf(m); return JSON.stringify({lots:S.lots(k).map(l=>[l.lot,l.onHand,l.expired,l.recalled]), avail:S.available(k), keys:Object.keys(S).join(",").slice(0,300), field:m.stock, qty:m.qty})`);
  M('start', await bal());
  const pay = async () => { for (let t = 0; t < 4; t++) { const c = page.locator('#nxP_cash'); await c.click(); await sleep(150); await page.keyboard.press('Control+A'); await page.keyboard.type('18', { delay: 20 }); await sleep(350); if ((await page.locator('#btnCheckout').getAttribute('aria-disabled')) !== 'true') break; } };
  const seen = []; await ev(`window.__t79=[]; const tc=document.getElementById('toastContainer'); new MutationObserver(()=>{[...tc.children].forEach(c=>{const t=c.textContent.trim(); if(t&&!window.__t79.includes(t)) window.__t79.push(t)})}).observe(tc,{childList:true,subtree:true}); return 1`);
  const one = async tag => { await typeSale('سيتامول'); const a = await avail(); M(tag + ' search row', a); await page.locator('#suggestionsBox .suggestion-item .sugg-primary').first().click(); await sleep(900); const n0 = await ev('return window.novaSales.list().length'); await pay(); await page.locator('#btnCheckout').click({ timeout: 8000 }); await sleep(2500); const n1 = await ev('return window.novaSales.list().length'); const lines = await ev('return window.novaCartLines().length'); const rem = await ev(`const r=document.getElementById('nxPayRem'); return r?r.textContent.trim():''`); const ts = await ev('return window.__t79.splice(0)'); M(tag + ' result', JSON.stringify({sold: n1 - n0, lines, rem, toasts: ts, bal: await bal()})); return { a, sold: n1 - n0, lines, rem, ts }; };
  const r1 = await one('sale 1'); await page.keyboard.press('Escape'); await ev(`const c=document.getElementById('novaSaleDone'); if(c) c.classList.remove('show'); return 1`); await sleep(800);
  const r2 = await one('sale 2');
  const p1 = /متوفر\s*([\d.]+)/.exec(r1.a), p2 = /متوفر\s*([\d.]+)/.exec(r2.a);
  atk(0, 'sale 1: search said متوفر ' + (p1 && p1[1]) + ' and the confirm sold it (sold ' + r1.sold + ', no refusal toast)', !!p1 && p1[1] === '2' && r1.sold === 1 && r1.ts.every(t => !/اتضبطت|ما اتمّش|ما اتمش/.test(t)), JSON.stringify(r1));
  atk(0, 'sale 2 (the LAST unit): search said متوفر ' + (p2 && p2[1]) + ', added, paid exactly, confirmed → SOLD, no «البيع ما اتمش», no item removed (sold ' + r2.sold + ')', !!p2 && p2[1] === '1' && r2.sold === 1 && !/البيع ما اتمش/.test(r2.rem) && r2.ts.every(t => !/اتضبطت|اتحذف|ما اتمّش|ما اتمش/.test(t)), JSON.stringify(r2));
  const fin = JSON.parse(await bal()); atk(0, 'the lots now say 0 on hand (the promise and the execution agree)', fin.lots[0][1] === 0 && fin.avail === 0, JSON.stringify(fin).slice(0, 200));
  await typeSale('سيتامول'); const a3 = await avail(); M('search after the last unit', a3);
  atk(0, 'the search now says out of stock (no «متوفر 1»)', /نفد|متوفر 0|صفر/.test(a3) && !/متوفر 1/.test(a3), a3.slice(0, 160));
  await ensureStock(); await typeQ('سيتامول 500'); await sleep(900);
  const row = await ev(`const t=[...document.querySelectorAll('#novaRows tr')].find(r=>/سيتامول 500/.test(r.textContent)); return t?(t.querySelector('td.pc-stock .nova-stock-n')||t.querySelector('td.pc-stock')||{}).textContent.replace(/\\s+/g,' ').trim().slice(0,60):'(row not found)'`);
  M('stock screen row after', row);
  atk(0, 'the stock screen shows the same balance (0) after the sale', /^0\b|^٠/.test(row) || /(^|\D)0(\D|$)/.test(row.split(' ')[0]), row);
  await shotN('79-1-after');
}
if (run(2)) { /* ---- R79 item 2: the red «البيع ما اتمش» line goes with the dialog / the next action ---- */
  const typeSale = async q => { await page.locator('#mainSearchInput').click(); await page.keyboard.press('Control+A'); await page.keyboard.press('Delete'); await page.keyboard.type(q, { delay: 30 }); await sleep(1400); };
  await page.locator('[data-page="sale"]').first().click(); await sleep(1500); await page.keyboard.press('Escape'); await sleep(300);
  await typeSale('ميدول'); await page.locator('#suggestionsBox .suggestion-item .sugg-primary').first().click(); await sleep(800);
  const st = () => ev(`const r=document.getElementById('nxPayRem'); return JSON.stringify({txt:r?r.textContent.trim():'', bail:!!(r&&r.getAttribute('data-nx-bail')), red:!!(r&&r.classList.contains('nx-short'))})`);
  /* the app's own bail() (the one a refused confirm calls) */
  await ev(`window.__nxBail('البيع ما اتمش'); return 1`); await sleep(400);
  const s1 = JSON.parse(await st()); M('after a refused confirm', s1); await shotN('79-2-banner');
  atk(1, 'the refusal line «البيع ما اتمش» is shown after a refused confirm', /البيع ما اتمش/.test(s1.txt) && s1.bail, JSON.stringify(s1));
  await typeSale('سيتال'); await sleep(500);
  const s2 = JSON.parse(await st()); M('after a new search started', s2);
  atk(1, 'a new search clears it', !s2.bail && !/البيع ما اتمش/.test(s2.txt), JSON.stringify(s2));
  await ev(`window.__nxBail('البيع ما اتمش'); return 1`); await sleep(300);
  await page.locator('#invoiceTableBody .qty-btn[data-act=inc]').first().click(); await sleep(700);
  const s3 = JSON.parse(await st()); M('after pressing + on a cart line', s3);
  atk(1, 'pressing a cart button clears it too', !s3.bail && !/البيع ما اتمش/.test(s3.txt), JSON.stringify(s3));
  await ev(`window.__nxBail('البيع ما اتمش'); return 1`); await sleep(300);
  await page.locator('#nxP_cash').click(); await sleep(300); await page.keyboard.type('5', { delay: 20 }); await sleep(500);
  const s4 = JSON.parse(await st()); M('after typing in a pay field', s4);
  atk(1, 'typing in a pay field clears it', !s4.bail && !/البيع ما اتمش/.test(s4.txt), JSON.stringify(s4));
  await ev(`const b=document.getElementById('btnClearInvoice'); return 1`);
}
if (run(3)) { /* ---- R79 item 8: the line-undo toast stays 20 s, shows its countdown, the button is >= 44 ---- */
  const typeSale = async q => { await page.locator('#mainSearchInput').click(); await page.keyboard.press('Control+A'); await page.keyboard.press('Delete'); await page.keyboard.type(q, { delay: 30 }); await sleep(1400); };
  await page.locator('[data-page="sale"]').first().click(); await sleep(1500); await page.keyboard.press('Escape'); await sleep(300);
  await typeSale('ميدول'); await page.locator('#suggestionsBox .suggestion-item .sugg-primary').first().click(); await sleep(900);
  const tin0 = () => ev(`const b=document.getElementById('btnUndoToast'); if(!b) return null; const t=b.closest('.toast').getBoundingClientRect(); const h=document.getElementById('nxHome'); const hr=h&&!h.hidden?h.getBoundingClientRect():null; return {t:[Math.round(t.left),Math.round(t.top),Math.round(t.right),Math.round(t.bottom)], strip:hr&&[Math.round(hr.left),Math.round(hr.top),Math.round(hr.right),Math.round(hr.bottom)], cd:(b.closest('.toast').querySelector('.toast-undo-cd')||{}).textContent}`);
  await page.locator('#invoiceTableBody [data-act=del]').first().click(); const t0 = Date.now(); await sleep(120); M('toast at 0.12 s', await tin0()); await sleep(600);
  const tin = () => ev(`const b=document.getElementById('btnUndoToast'); if(!b) return null; const r=b.getBoundingClientRect(), t=b.closest('.toast').getBoundingClientRect(), cd=b.closest('.toast').querySelector('.toast-undo-cd'); const h=document.getElementById('nxHome'); const hr=h&&!h.hidden?h.getBoundingClientRect():null; const ov=hr&&!(t.right<=hr.left||t.left>=hr.right||t.bottom<=hr.top||t.top>=hr.bottom); return {w:Math.round(r.width),h:Math.round(r.height),cd:cd?cd.textContent:'',inView:t.left>=0&&t.right<=innerWidth&&t.top>=0&&t.bottom<=innerHeight, overStrip:!!ov}`);
  const a = await tin(); M('toast at 0.7 s', a); await shotN('79-8-toast');
  atk(7, 'the undo toast shows a countdown and its «تراجع» button is at least 44×44: ' + JSON.stringify(a), !!a && a.h >= 44 && a.w >= 44 && /\d+ (ث|s)/.test(a.cd) && a.inView && !a.overStrip, JSON.stringify(a));
  /* another message arrives meanwhile (a search, a hint): the undo toast must survive */
  await ev(`window.showToast('رسالة تانية للاختبار'); return 1`); await sleep(500); await page.mouse.move(600, 300); await typeSale('سيتال'); await sleep(500);
  const b = await tin(); M('toast after another message + a new search (+ ' + ((Date.now() - t0) / 1000).toFixed(1) + ' s)', b);
  atk(7, 'another message and a new search do NOT wipe it', !!b, JSON.stringify(b));
  await sleep(Math.max(0, 15500 - (Date.now() - t0))); const c = await tin(); M('at 15.5 s', c);
  atk(7, 'still on screen at 15.5 s with the countdown running (' + (c && c.cd) + ')', !!c && /\d+ (ث|s)/.test(c.cd), JSON.stringify(c));
  await sleep(Math.max(0, 19300 - (Date.now() - t0))); const d19 = await tin(); await sleep(Math.max(0, 21800 - (Date.now() - t0))); const d22 = await tin();
  M('at 19.3 s / 21.8 s', [d19 && d19.cd, d22]);
  atk(7, 'still there at 19.3 s, gone by 21.8 s (20 s)', !!d19 && !d22, JSON.stringify([d19, d22]));
  /* pressing it with the mouse restores the line */
  await typeSale(''); await sleep(300);
  await typeSale('ميدول'); await page.locator('#suggestionsBox .suggestion-item .sugg-primary').first().click(); await sleep(900);
  await page.locator('#invoiceTableBody [data-act=del]').first().click(); await sleep(700);
  const n0 = await ev('return window.novaCartLines().length'); await page.locator('#btnUndoToast').click(); await sleep(700); const n1 = await ev('return window.novaCartLines().length');
  atk(7, 'pressing «تراجع» with the mouse brings the line back (' + n0 + ' → ' + n1 + ')', n0 === 0 && n1 === 1, JSON.stringify([n0, n1]));
}
if (run(4)) { /* ---- R79 items 3 (بدائل beside the name, every row), 4 (register the ingredient), 6 (light stock list), 7 (item window at top), 9 (cheapest-first order) ---- */
  await ev(`window.__nxOldAlts=1; return 1`); /* R80: the old item-card path (superseded by the alternatives list, R80 item 1) stays reachable for this old block */
  const injectBig = () => ev(`const P=window.NOVA_DEMO.products; if(!P.some(p=>p.id==='r78-big-0')){ for(let i=0;i<150;i++){ P.push({id:'r78-big-'+i, barcode:'62299788'+String(1000+i), name:'باراسيتامول '+(['500','1000','250','650'][i%4])+' مجم '+(10+i%7)+' قرص '+['اكسترا','فورت','','بلس','كيد'][i%5]+' ر'+i, price: 10+((i*7)%53), generic:'Paracetamol', strength:(['500','1000','250','650'][i%4])+' مجم', pack:(10+i%7)+' قرص'}); } try{window.novaSearch.rebuild()}catch(e){} } return P.length`);
  await injectBig();
  const T0 = Date.now(); await ensureStock(); const tOpen = Date.now() - T0; await sleep(1500);
  const rowsInfo = () => ev(`const rows=[...document.querySelectorAll('#novaRows tr')].filter(t=>!t.classList.contains('nx-sec')&&t.cells.length>1); let noBtn=0, small=0, tall=0, hs=[], disabled=0, working=0, ovl=0, noReason=0; rows.forEach(t=>{ const c=t.cells[0]; const b=c.querySelector('.nx-alt-btn:not(.nx-reg)'); const rr=t.getBoundingClientRect(); hs.push(Math.round(rr.height)); if(!b){noBtn++; return;} const br=b.getBoundingClientRect(); if(br.height<43.5||br.width<44) small++; if(b.disabled){disabled++; if(!/غير متاحة/.test(b.textContent)||!/غير مسجّلة/.test(b.textContent)) noReason++;} else working++; const tw=document.createTreeWalker(c,NodeFilter.SHOW_TEXT); let nt, o=0; while(nt=tw.nextNode()){ if(b.contains(nt)||!nt.textContent.trim()) continue; const r2=document.createRange(); r2.selectNodeContents(nt); const pe=nt.parentElement, ck=getComputedStyle(pe).overflow==='hidden'?pe.getBoundingClientRect():null; [...r2.getClientRects()].forEach(q=>{ if(ck){ if(q.right<ck.left||q.left>ck.right) return; q={left:Math.max(q.left,ck.left),right:Math.min(q.right,ck.right),top:q.top,bottom:q.bottom}; } const w2=Math.min(q.right,br.right)-Math.max(q.left,br.left), h2=Math.min(q.bottom,br.bottom)-Math.max(q.top,br.top); if(w2>2&&h2>2) o++; }); } if(o){ ovl++; if(!window.__ovx) window.__ovx=[]; if(window.__ovx.length<3) window.__ovx.push(c.textContent.replace(/\\s+/g,' ').slice(0,60)+' | '+Math.round(c.getBoundingClientRect().width)); } }); hs.sort((a,b)=>a-b); return {ex:(window.__ovx||[]), n:rows.length, noBtn, small, disabled, working, noReason, ovl, medH:hs[Math.floor(hs.length/2)], maxH:hs[hs.length-1], dom:document.querySelectorAll('#novaRows tr').length}`);
  const r0 = await rowsInfo(); M('stock rows (default list)', r0); await shotN('79-3-rows');
  atk(2, 'EVERY visible row has a «بدائل» button (' + r0.n + ' rows, ' + r0.noBtn + ' without; ' + r0.working + ' working, ' + r0.disabled + ' disabled with the reason inside)', r0.n > 0 && r0.noBtn === 0 && r0.noReason === 0, JSON.stringify(r0));
  atk(2, 'every «بدائل» is at least 44×44 and sits BESIDE the name (touches no name text): small ' + r0.small + ', overlapping ' + r0.ovl, r0.small === 0 && r0.ovl === 0, JSON.stringify(r0));
  atk(2, 'rows are compact: median row ' + r0.medH + 'px, tallest ' + r0.maxH + 'px (was ~95px for the rows with the button under the name)', r0.medH <= 76 && r0.maxH <= 100, JSON.stringify(r0));
  /* an unknown-stock row with a recorded ingredient: a WORKING button */
  await ev(`const p=window.NOVA_DEMO.products.find(x=>x.barcode==='30017213')||window.NOVA_DEMO.products.find(x=>/كالترات/.test(x.name)); if(p) window.novaItemMeta.set(p,{generic:'calcium'}); return p?p.name:'none'`); await sleep(1800);
  const u1 = await ev(`const t=[...document.querySelectorAll('#novaRows tr')].find(x=>/30017213|كالترات/.test(x.textContent)); if(!t) return null; const b=t.cells[0].querySelector('.nx-alt-btn'); return {txt:t.cells[0].textContent.replace(/\s+/g,' ').slice(0,60), btn:b?b.textContent.trim():null, disabled:b?b.disabled:null, stock:(t.querySelector('td.pc-stock')||{}).textContent}`); M('unknown-stock row with a recorded ingredient', u1);
  atk(2, 'an unknown-stock row WITH a recorded ingredient has a WORKING «بدائل» (not disabled)', !!u1 && u1.btn === 'بدائل' && u1.disabled === false, JSON.stringify(u1));
  await ev(`const t=[...document.querySelectorAll('#novaRows tr')].find(x=>/30017213|كالترات/.test(x.textContent)); t.scrollIntoView({block:'center'}); return 1`); await sleep(300);
  /* item 7: the window opens at the top */
  const pt = await ev(`const t=[...document.querySelectorAll('#novaRows tr')].find(x=>/كالترات/.test(x.textContent)); const b=t.cells[0].querySelector('.nx-alt-btn'); b.scrollIntoView({block:'center',behavior:'instant'}); const r=b.getBoundingClientRect(); return [r.left+r.width/2, r.top+r.height/2]`); await sleep(900); const pt2 = await ev(`const t=[...document.querySelectorAll('#novaRows tr')].find(x=>/كالترات/.test(x.textContent)); const b=t.cells[0].querySelector('.nx-alt-btn'); const r=b.getBoundingClientRect(); const top=document.elementFromPoint(r.left+r.width/2, r.top+r.height/2); return [r.left+r.width/2, r.top+r.height/2, top===b||b.contains(top)?'hit':'COVERED by '+(top&&(top.id||top.className||top.tagName))]`); M('click point', pt2); await page.mouse.click(pt2[0], pt2[1]); await sleep(1800);
  const w7 = await ev(`const dl=document.querySelector('.nova-ic-dialog'); if(!dl) return null; const body=dl.querySelector('.nova-ic-body'); const dr=dl.getBoundingClientRect(); const h=dl.querySelector('h2,h1,.nova-ic-title,header'); const hr=h?h.getBoundingClientRect():null; const alt=[...dl.querySelectorAll('details')].find(x=>/البدائل|Alternatives/.test((x.querySelector('summary')||{}).textContent||'')); return {bodyTop:body?body.scrollTop:-1, dlgTop:dl.scrollTop, head:hr&&{top:Math.round(hr.top-dr.top), bottom:Math.round(hr.bottom), inView:hr.top>=dr.top-1&&hr.bottom<=innerHeight}, altOpen:!!(alt&&alt.open), title:(h||{}).textContent&&h.textContent.replace(/\s+/g,' ').slice(0,60)}`); M('item window after «بدائل»', w7); await shotN('79-7-dialog');
  atk(6, 'the item window opens AT THE TOP with its title fully visible, alternatives section open below: ' + JSON.stringify(w7), !!w7 && w7.bodyTop === 0 && w7.dlgTop === 0 && !!w7.head && w7.head.inView && w7.altOpen, JSON.stringify(w7));
  /* item 9: strict order inside the alternatives */
  await page.keyboard.press('Escape'); await sleep(500); await ev(`const b=document.querySelector('.nova-ic-dialog [data-ic-act="close"]'); if(b) b.click(); return 1`); await sleep(400);
  await typeQ('سيتامول'); await sleep(1200);
  const pb = await ev(`const t=[...document.querySelectorAll('#novaRows tr')].find(x=>/سيتامول/.test(x.cells[0].textContent)); const b=t&&t.cells[0].querySelector('.nx-alt-btn:not(.nx-reg)'); if(!b) return null; b.scrollIntoView({block:'center',behavior:'instant'}); return 1`); await sleep(300);
  const pq = await ev(`const t=[...document.querySelectorAll('#novaRows tr')].find(x=>/سيتامول/.test(x.cells[0].textContent)); const r=t.cells[0].querySelector('.nx-alt-btn:not(.nx-reg)').getBoundingClientRect(); return [r.left+r.width/2, r.top+r.height/2, t.cells[0].querySelector('.nx-alt-btn:not(.nx-reg)').disabled]`); M('سيتامول button', pq); await page.mouse.click(pq[0], pq[1]); await sleep(2200); await shotN('79-9-alts');
  M('alt dom', await ev(`const dl=document.querySelector('.nova-ic-dialog'); return JSON.stringify([...dl.querySelectorAll('details')].map(x=>[x.id,x.className,(x.querySelector('summary')||{}).textContent&&x.querySelector('summary').textContent.replace(/\\s+/g,' ').slice(0,40),x.querySelectorAll('tr').length,x.open]))`)); const alts = await ev(`const dl=document.querySelector('.nova-ic-dialog'); const note=(dl.querySelector('.nx-altnote')||{}).textContent||''; const rows=[...dl.querySelectorAll('details')].filter(x=>/البدائل|Alternatives/.test((x.querySelector('summary')||{}).textContent||'')).flatMap(x=>[...x.querySelectorAll('table tr')]).map(r=>{const tds=r.querySelectorAll('td'); return {n:tds[0]?tds[0].textContent.replace(/\s+/g,' ').slice(0,28):'', p:parseFloat((tds[1]||{}).textContent), s:(tds[2]||{}).textContent.replace(/\s+/g,' ').trim()}}); return {note, rows}`); M('alternatives list', JSON.stringify(alts).slice(0, 700));
  const grp = s => /غير معروف/.test(s) ? 1 : /نفد|صفر/.test(s) ? 2 : /رصيد\s*[\d.]+/.test(s) ? 0 : 1;
  let okOrd = alts.rows.length > 1; for (let i = 1; i < alts.rows.length; i++) { const a = alts.rows[i - 1], b = alts.rows[i]; if (grp(a.s) > grp(b.s)) okOrd = false; if (grp(a.s) === grp(b.s) && a.p > b.p + 1e-9) okOrd = false; }
  atk(8, 'alternatives are strictly ordered: known stock, then unknown, then zero — and inside each group price ascending (' + alts.rows.length + ' rows); the banner says «الأرخص الأول»', okOrd && /الأرخص الأول/.test(alts.note), JSON.stringify(alts).slice(0, 400));
  atk(8, 'unknown-stock alternatives say «غير معروف» inside the list', alts.rows.some(r => /غير معروف/.test(r.s)), JSON.stringify(alts.rows.map(r => r.s)));
  await page.keyboard.press('Escape'); await sleep(600); await ev(`const b=document.querySelector('.nova-ic-dialog [data-ic-act="close"]'); if(b) b.click(); return 1`); await sleep(500);
  /* item 4: Panadol Migraine — honest mark, register button, manager approval by name, then alternatives work */
  await typeQ('بانادول ميجرين'); await sleep(1300);
  const m0 = await ev(`const t=[...document.querySelectorAll('#novaRows tr')].filter(x=>!x.classList.contains('nx-sec')&&x.cells.length>1)[0]; if(!t) return null; const c=t.cells[0]; const mk=c.querySelector('.nx-noing'), rg=c.querySelector('.nx-reg'), off=c.querySelector('.nx-alt-off'); const mr=mk&&mk.getBoundingClientRect(), tr=t.getBoundingClientRect(); return {name:c.textContent.replace(/\s+/g,' ').slice(0,70), mark:mk&&mk.textContent, markW:mr&&Math.round(mr.width), rowH:Math.round(tr.height), reg:!!rg, regH:rg&&Math.round(rg.getBoundingClientRect().height), offTxt:off&&off.textContent.replace(/\s+/g,' ')}`); M('Panadol Migraine (stock)', m0); await shotN('79-4-migraine');
  atk(3, 'Panadol Migraine: «المادة الفعالة: غير مسجّلة» is shown compactly (' + (m0 && m0.markW) + 'px wide, row ' + (m0 && m0.rowH) + 'px), a «سجّل المادة الفعالة» button (' + (m0 && m0.regH) + 'px) and a disabled «بدائل — غير متاحة»', !!m0 && /غير مسجّلة/.test(m0.mark || '') && m0.markW <= 260 && m0.reg && m0.regH >= 44 && /غير متاحة/.test(m0.offTxt || ''), JSON.stringify(m0));
  { const q = await ev(`const b=document.querySelector('#novaRows tr .nx-reg'); b.scrollIntoView({block:'center',behavior:'instant'}); const r=b.getBoundingClientRect(); return [r.left+r.width/2, r.top+r.height/2]`); await sleep(300); const q2 = await ev(`const r=document.querySelector('#novaRows tr .nx-reg').getBoundingClientRect(); return [r.left+r.width/2, r.top+r.height/2]`); await page.mouse.click(q2[0], q2[1]); } await sleep(700);
  const dlg1 = await ev(`const d=document.getElementById('nxRegIng'); return !!d`); atk(3, 'pressing «سجّل المادة الفعالة» opens the registration window', dlg1);
  await page.locator('#nxRegIngIn').fill('باراسيتامول'); await page.locator('#nxRegIngOk').click(); await sleep(900);
  const ask1 = await ev(`const d=document.getElementById('novaSaleApproval'); const w=document.getElementById('nxWhy'); return {approval:!!(d&&d.getClientRects().length), why:!!(w&&w.getClientRects().length), txt:(d?d.innerText:'').replace(/\s+/g,' ').slice(0,120)}`); M('approval asked', ask1);
  const before = await ev(`const p=window.NOVA_DEMO.products.find(x=>/ميجرين|ميجرن|migraine/i.test(x.name)); return p?String(p.generic||''):'?'`);
  atk(3, 'it asks for a manager approval by name (and a reason) — nothing is saved before it (ingredient still «' + before + '»)', (ask1.approval || ask1.why) && before === '', JSON.stringify(ask1));
  if (await page.locator('#novaSaUser').isVisible().catch(() => false)) { await approve('هاني'); await sleep(700); }
  if (await page.locator('#nxWhyIn').isVisible().catch(() => false)) { await whySubmit('استكمال بيانات'); await sleep(1200); }
  await sleep(1500);
  const after = await ev(`const p=window.NOVA_DEMO.products.find(x=>/ميجرين|ميجرن|migraine/i.test(x.name)); const m=JSON.parse(localStorage.getItem('nova-rx-item-meta-v1')||'{}'); return JSON.stringify({generic:p?p.generic:null, meta:Object.values(m).map(x=>x.generic).filter(Boolean)})`); M('after approval', after);
  const m1 = await ev(`const t=[...document.querySelectorAll('#novaRows tr')].filter(x=>!x.classList.contains('nx-sec')&&x.cells.length>1)[0]; const c=t?t.cells[0]:null; const b=c&&c.querySelector('.nx-alt-btn:not(.nx-reg)'); return {mark:!!(c&&c.querySelector('.nx-noing')), btn:b&&b.textContent.trim(), disabled:b&&b.disabled}`); M('row after registering', m1);
  atk(3, 'after the approval the ingredient is saved and the row\'s «بدائل» WORKS (mark gone)', /باراسيتامول/.test(after) && m1.btn === 'بدائل' && m1.disabled === false && !m1.mark, JSON.stringify([after, m1]));
  /* item 6: light stock list */
  await typeQ(''); await sleep(1200);
  for (let i = 0; i < 6; i++) { const b = page.locator('#novaStockMore'); if (await b.count() && await b.isEnabled()) { await b.click(); await sleep(900); } }
  const dm = await ev(`return {dom:document.querySelectorAll('#novaRows tr').length, msg:(document.querySelector('.nova-stock-more-bar')||{}).textContent}`); M('after pressing «عرض المزيد» 6 times', dm);
  atk(5, 'the page never holds more than 500 rows (' + dm.dom + ') and the bar says how many exist', dm.dom <= 510 && /4,3|4,5|من/.test(dm.msg || ''), JSON.stringify(dm));
  await page.locator('[data-page="sale"]').first().click(); await sleep(1500);
  const tR = Date.now(); await ensureStock(); await page.locator('#novaRows tr').first().waitFor({ timeout: 60000 }); const tRet = Date.now() - tR; await sleep(800);
  const dr = await ev(`return {dom:document.querySelectorAll('#novaRows tr').length, tot:(document.getElementById('nxScope')||{}).textContent}`); M('returning to stock: ms / rows', JSON.stringify([tRet, dr]));
  atk(5, 'returning to the stock screen is light: ' + tRet + ' ms, ' + dr.dom + ' rows in the page (was ~1 minute / thousands)', tRet < 6000 && dr.dom <= 140, JSON.stringify([tRet, dr]));
  const tS = Date.now(); await typeQ('سيتامول'); const tSearch = Date.now() - tS; await sleep(300);
  const sr = await ev(`return {dom:document.querySelectorAll('#novaRows tr').length, scope:(document.getElementById('nxScope')||{}).textContent, fl:(window.__nxFL||[]).length}`); M('search «سيتامول»', JSON.stringify([tSearch, sr]));
  const scN = /([\d,]+)\s*صنف/.exec(sr.scope || ''); 
  atk(5, 'search works on the WHOLE set and the total is honest: scope says ' + (scN && scN[1]) + ', matched ' + sr.fl + ', typing+results took ' + tSearch + ' ms', !!scN && Number(scN[1].replace(/,/g, '')) === sr.fl && tSearch < 5000, JSON.stringify([tSearch, sr]));
  await typeQ(''); await sleep(1200); const tw0 = Date.now(); await page.mouse.move(700, 600); for (let i = 0; i < 12; i++) { await page.mouse.wheel(0, 700); await sleep(60); } const tWheel = Date.now() - tw0; const sc = await ev(`return Math.round(document.getElementById('novaPageView').scrollTop)`);
  M('mouse-wheel scroll', JSON.stringify([tWheel, sc])); atk(5, 'scrolling the list by mouse wheel is instant (12 wheel steps in ' + tWheel + ' ms, scrolled ' + sc + 'px)', tWheel < 5000 && sc > 1000, JSON.stringify([tWheel, sc]));
}
if (run(5)) { /* ---- R79 items 5 (header), 10 (offers/points line), 11 (price age), «ج.م» never broken ---- */
  const hdr = () => ev(`const tbl=document.querySelector('#novaRows').closest('table'); const top=tbl.getBoundingClientRect().top; const els=[...document.querySelectorAll('#novaPageView button, #novaPageView input, #novaPageView select, #novaPageView summary, #novaPageView a')].filter(e=>{const r=e.getBoundingClientRect(), cs=getComputedStyle(e); return r.width>0&&r.height>0&&r.bottom<=top+2&&r.top>40&&cs.visibility!=='hidden'}); const ys=els.map(e=>Math.round(e.getBoundingClientRect().top)).sort((a,b)=>a-b); const rows=[]; ys.forEach(y=>{ if(!rows.length||y-rows[rows.length-1]>=24) rows.push(y) }); return {top:Math.round(top), controls:els.length, rows:rows.length, rowYs:rows, minH:Math.min(...els.map(e=>Math.round(e.getBoundingClientRect().height)))}`);
  const ovl = () => ev(`const tbl=document.querySelector('#novaRows').closest('table'); const top=tbl.getBoundingClientRect().top; const sel='#novaPageView button,#novaPageView input,#novaPageView select,#novaPageView h1,#novaPageView #nxScope,#novaPageView #nxStockKnown,#novaPageView #nxPD,#novaPageView #nxK .nx-k1,#novaPageView #nxK>*'; const els=[...document.querySelectorAll(sel)].filter(e=>{const r=e.getBoundingClientRect(), cs=getComputedStyle(e); return r.width>2&&r.height>2&&r.bottom<=top+2&&r.top>36&&cs.visibility!=='hidden'&&cs.display!=='none'}); const bad=[]; for(let i=0;i<els.length;i++)for(let j=i+1;j<els.length;j++){const a=els[i],b=els[j]; if(a.contains(b)||b.contains(a)) continue; const p=a.getBoundingClientRect(),q=b.getBoundingClientRect(); const w=Math.min(p.right,q.right)-Math.max(p.left,q.left), h=Math.min(p.bottom,q.bottom)-Math.max(p.top,q.top); if(w>3&&h>3) bad.push((a.id||a.className||a.tagName).toString().slice(0,20)+'×'+(b.id||b.className||b.tagName).toString().slice(0,20)+' '+Math.round(w)+'x'+Math.round(h));} const vis=els.filter(e=>{const r=e.getBoundingClientRect(); return r.right>innerWidth+1||r.left<-1}).map(e=>(e.id||e.className).toString().slice(0,20)); return {n:els.length,bad,off:vis}`);
  await page.evaluate(() => localStorage.removeItem('nova-rx-offers-v1'));
  await ensureStock(); await typeQ(''); await ev(`document.getElementById('novaPageView').scrollTop=0; return 1`); await sleep(1800);
  const h0 = await hdr(); M('stock header (default view)', h0); await shotN('79-5-header');
  const bands = await ev(`const R=document.querySelector('aside.inv-rail'); const ys=[...R.children].filter(e=>{const r=e.getBoundingClientRect(); return r.width>0&&r.height>0}).map(e=>Math.round(e.getBoundingClientRect().top)); const u=[...new Set(ys)].sort((a,b)=>a-b); const rows=[]; u.forEach(y=>{ if(!rows.length||y-rows[rows.length-1]>=24) rows.push(y) }); const pnl=document.querySelector('.nova-prod-panel').getBoundingClientRect().top; const hd=document.querySelector('#novaPageView>.nova-page-header').getBoundingClientRect(); return {railRows:rows.length, rowYs:rows, railH:Math.round(R.getBoundingClientRect().height), pageHeaderBottom:Math.round(hd.bottom), tableTop:Math.round(pnl)}`);
  M('rail rows + table top', bands);
  atk(4, 'rail: exactly TWO rows (tools moved into the rail row: ' + JSON.stringify(bands.rowYs) + ')', bands.railRows === 2, JSON.stringify(bands));
  const o0 = await ovl(); M('overlaps / off-screen', o0);
  atk(4, 'zero overlap and nothing off-screen in the header (' + o0.n + ' items checked)', o0.bad.length === 0 && o0.off.length === 0, JSON.stringify(o0));
  atk(4, 'every control in the header is at least 44px tall (min ' + h0.minH + ')', h0.minH >= 44, JSON.stringify(h0));
  const tgt = 220; /* R80 (Nova): <= 220 at BOTH 1366 and 1920 */
  atk(4, 'table starts at ' + bands.tableTop + 'px (target ≤ ' + 220 + ' — was ' + (W >= 1800 ? '~330 at 1920' : '~') + ')', bands.tableTop <= tgt, JSON.stringify(bands));
  const pr = await ev(`const cells=[...document.querySelectorAll('#novaRows td.pc-price')].slice(0,120); let bad=0; cells.forEach(c=>{const rg=document.createRange(); rg.selectNodeContents(c); const t=new Set([...rg.getClientRects()].filter(r=>r.width>0).map(r=>Math.round(r.top))); if(t.size>1) bad++;}); return {n:cells.length,bad}`);
  atk(4, '«ج.م» never wraps to a second line (' + pr.n + ' price cells checked, ' + pr.bad + ' broken)', pr.n > 0 && pr.bad === 0, JSON.stringify(pr));
  /* item 11: the price date says its age */
  const pd = await ev(`const e=document.getElementById('nxPD'); const t=e?(e.title||e.textContent):''; const m=/(\\d{1,2})\\/(\\d{1,2})\\/(\\d{4})/.exec(t); const n=new Date(); const age=m?Math.round((new Date(n.getFullYear(),n.getMonth(),n.getDate())-new Date(+m[3],+m[2]-1,+m[1]))/864e5):null; return {t,age}`);
  M('price date line', pd);
  atk(10, 'the price date shows how old it is: «' + pd.t + '»', pd.age !== null && (pd.age <= 0 ? /النهارده/.test(pd.t) : pd.age === 1 ? /من يوم/.test(pd.t) : pd.t.includes('من ' + pd.age + ' يوم')), JSON.stringify(pd));
  /* item 10: today's offers + points in one line, no overlap */
  const o1 = await ev(`const e=document.getElementById('nxKOff'); if(!e) return null; const r=e.getBoundingClientRect(); const top=document.querySelector('.nova-prod-panel').getBoundingClientRect().top; return {t:e.textContent.trim(), title:e.title, above:r.bottom<=top+1, h:Math.round(r.height), w:Math.round(r.width), lines:new Set([...(()=>{const g=document.createRange(); g.selectNodeContents(e); return [...g.getClientRects()].map(x=>Math.round(x.top))})()]).size}`);
  M('offers line (no offers)', o1); await shotN('79-10-offers');
  atk(9, 'header line shows offers + points: «' + (o1 && o1.t) + '» (one line, above the table)', !!o1 && /نقطة لكل 10 ج\.م/.test(o1.t) && o1.above && o1.lines === 1, JSON.stringify(o1));
  await page.evaluate(() => localStorage.setItem('nova-rx-offers-v1', JSON.stringify({ offers: [{ id: 't1', active: true, type: 'pct', pct: 10, name: 'خصم الشتاء', from: '2026-12-01', to: '2026-12-31' }, { id: 't2', active: true, type: 'bxgy', buy: 2, get: 1, name: 'اشتري 2 وخد 1', from: '2026-12-01', to: '2026-12-31' }] })));
  await page.locator('[data-page="sale"]').first().click(); await sleep(1200); await ensureStock(); await sleep(1800);
  const o2 = await ev(`const e=document.getElementById('nxKOff'); return e&&{t:e.textContent.trim(), title:e.title}`); M('offers line (2 offers)', o2); await shotN('79-10-offers2');
  atk(9, 'with 2 active offers the line says «2» and the tooltip lists them', !!o2 && /العروض النهارده:\s*2/.test(o2.t) && /خصم الشتاء/.test(o2.title), JSON.stringify(o2));
  const o3 = await ovl(); atk(9, 'the summary covers no row, button or text (still zero overlap)', o3.bad.length === 0 && o3.off.length === 0, JSON.stringify(o3));
  await page.evaluate(() => localStorage.removeItem('nova-rx-offers-v1'));
}
console.log('console errors:', JSON.stringify(errors.slice(0, 3)));
const bad = A.flat().filter(x => !x).length; console.log(bad ? `FAIL ${bad}` : 'ALL PASS ' + A.flat().length); await browser.close(); process.exit(bad ? 1 : 0);
