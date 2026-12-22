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
if (run(1)) { /* ---- R80 items 1 (alternatives dialog), 2 (sale «بدائل» beside the name), 4 («ج.م» one line), 6 (header above all rows), 7 (reason chip keeps typed text) ---- */
  const injectBig = () => ev(`const P=window.NOVA_DEMO.products; if(!P.some(p=>p.id==='r78-big-0')){ for(let i=0;i<150;i++){ P.push({id:'r78-big-'+i, barcode:'62299788'+String(1000+i), name:'باراسيتامول '+(['500','1000','250','650'][i%4])+' مجم '+(10+i%7)+' قرص '+['اكسترا','فورت','','بلس','كيد'][i%5]+' ر'+i, price: 10+((i*7)%53), generic:'Paracetamol', strength:(['500','1000','250','650'][i%4])+' مجم', pack:(10+i%7)+' قرص'}); } try{window.novaSearch.rebuild()}catch(e){} } return P.length`);
  await injectBig();
  const clickEl = async sel => { const q = await ev(`const b=document.querySelector(${JSON.stringify(sel)}); if(!b) return null; b.scrollIntoView({block:'center',behavior:'instant'}); return 1`); if (!q) return false; await sleep(350); const r = await ev(`const r=document.querySelector(${JSON.stringify(sel)}).getBoundingClientRect(); return [r.left+r.width/2, r.top+r.height/2]`); await page.mouse.click(r[0], r[1]); return true; };
  /* item 1 */
  await ensureStock(); await typeQ('سيتامول'); await sleep(1500);
  const q1 = await ev(`const t=[...document.querySelectorAll('#novaRows tr')].find(x=>/سيتامول/.test(x.cells[0].textContent)); const b=t&&t.cells[0].querySelector('.nx-alt-btn:not(.nx-reg):not(.nx-alt-off)'); if(!b) return null; b.setAttribute('data-r80','1'); return 1`);
  await clickEl('[data-r80]'); await sleep(900);
  const dl = await ev(`const d=document.getElementById('nxAltsDlg'); if(!d) return null; const c=d.firstElementChild, cr=c.getBoundingClientRect(); const note=document.getElementById('nxAltsNote'); const nr=note.getBoundingClientRect(); const rows=[...d.querySelectorAll('.nx-ar')]; const btns=[...d.querySelectorAll('[data-nx-aadd]')].map(b=>{const r=b.getBoundingClientRect(); return [Math.round(r.width),Math.round(r.height)]}); const back=document.getElementById('nxAltsBack').getBoundingClientRect(); return {top:Math.round(cr.top), inView: cr.top>=0 && cr.top<200, noteH:Math.round(nr.height), noteClipped: note.scrollHeight>note.clientHeight+1||note.scrollWidth>note.clientWidth+1, noteText:note.textContent.length, rows:rows.length, minBtnH:Math.min(...btns.map(b=>b[1])), minBtnW:Math.min(...btns.map(b=>b[0])), btns:btns.length, backH:Math.round(back.height), scroll:d.scrollTop}`);
  M('alternatives dialog', dl); await shotN('80-1-alts');
  atk(0, 'a click on «بدائل» in the stock list opens the alternatives list at once (top ' + (dl && dl.top) + 'px, scroll ' + (dl && dl.scroll) + ', ' + (dl && dl.rows) + ' alternatives)', !!dl && dl.inView && dl.scroll === 0 && dl.rows >= 1, JSON.stringify(dl));
  atk(0, 'the order note is complete (not clipped, ' + (dl && dl.noteText) + ' chars) and every «ضيف للبيع» is ≥ 44 (min ' + (dl && dl.minBtnW) + 'x' + (dl && dl.minBtnH) + '), «رجوع» ' + (dl && dl.backH) + 'px', !!dl && !dl.noteClipped && dl.minBtnH >= 44 && dl.minBtnW >= 44 && dl.backH >= 44 && dl.noteText > 80, JSON.stringify(dl));
  await clickEl('#nxAltsBack'); await sleep(500);
  const gone = await ev(`return [!document.getElementById('nxAltsDlg'), document.body.dataset.activePage]`);
  atk(0, '«رجوع للمخزون» closes it and stays on the stock screen', gone[0] && gone[1] === 'products', JSON.stringify(gone));
  await clickEl('[data-r80]'); await sleep(900);
  await ev(`const o=window.novaCartLines&&window.novaCartLines().length; window.__r80lines=o||0; const b=[...document.querySelectorAll('#nxAltsDlg [data-nx-aadd]')].find(x=>!x.disabled); window.__r80name=b?b.closest('.nx-ar').querySelector('b').textContent:''; if(b) b.setAttribute('data-r80add','1'); return 1`);
  await clickEl('[data-r80add]'); await sleep(2200);
  const add = await ev(`const ln=(window.novaCartLines&&window.novaCartLines())||[]; return {page:document.body.dataset.activePage, dlg:!!document.getElementById('nxAltsDlg'), lines:ln.length, names:ln.map(l=>l.name), want:window.__r80name}`);
  M('after «ضيف للبيع»', add); await shotN('80-1-added');
  atk(0, '«ضيف للبيع» added the alternative to the invoice and returned to the SALE screen: ' + JSON.stringify(add), add.page === 'sale' && !add.dlg && add.lines >= 1 && add.names.some(n => add.want && add.want.indexOf(String(n).slice(0, 8)) >= 0 || String(n) === add.want), JSON.stringify(add));
  /* item 2 */
  await page.keyboard.press('Escape'); await page.locator('#mainSearchInput').click(); await page.keyboard.press('Control+A'); await page.keyboard.press('Delete'); await page.keyboard.type('سيتال', { delay: 30 }); await sleep(1800);
  const ra = await ev(`const out=[]; [...document.querySelectorAll('#suggestionsBox .suggestion-item')].slice(0,12).forEach(it=>{ const b=it.querySelector('.nx-ra[data-ra=subs], .nx-ra-off'); if(!b) return; const br=b.getBoundingClientRect(); let ovl=0; it.querySelectorAll('.sugg-primary, .sugg-sub').forEach(e=>{ const tw=document.createTreeWalker(e,NodeFilter.SHOW_TEXT); let nt; while(nt=tw.nextNode()){ if(!nt.textContent.trim()) continue; const rg=document.createRange(); rg.selectNodeContents(nt); [...rg.getClientRects()].forEach(q=>{ const w2=Math.min(q.right,br.right)-Math.max(q.left,br.left), h2=Math.min(q.bottom,br.bottom)-Math.max(q.top,br.top); if(w2>2&&h2>2) ovl++; }); } }); const pr=it.querySelector('.sugg-primary').getBoundingClientRect(); out.push({w:Math.round(br.width), h:Math.round(br.height), besideName: br.top < pr.bottom && br.bottom > pr.top, ovl}); }); return out`);
  M('sale «بدائل» buttons', JSON.stringify(ra));
  atk(1, 'every sale-list «بدائل» (working or disabled: ' + ra.length + ' rows) is ≥ 44×44 and BESIDE the name (same height band, no overlap with the name text)', ra.length >= 3 && ra.every(r => r.h >= 44 && r.w >= 44 && r.besideName && r.ovl === 0), JSON.stringify(ra));
  /* item 4: «ج.م» on one line, sale list + stock */
  const wrapScan = () => ev(`let tot=0, bad=[]; const rx=/\\d[\\d,.]*\\s*ج\\.م|ج\\.م\\s*\\d[\\d,.]*|\\d[\\d,.]*\\s*EGP/; const walker=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT); let nt; while(nt=walker.nextNode()){ const t=nt.textContent; if(!rx.test(t)||t.trim().length>24) continue; const pe=nt.parentElement; if(!pe||!pe.getClientRects().length) continue; const rg=document.createRange(); rg.selectNodeContents(nt); const tops=new Set([...rg.getClientRects()].filter(q=>q.width>0).map(q=>Math.round(q.top/4))); tot++; if(tops.size>1) bad.push(t.trim().slice(0,24)); } return {tot, bad:bad.slice(0,6), nbad:bad.length}`);
  const ws1 = await wrapScan(); M('«ج.م» scan (sale list)', ws1);
  await page.keyboard.press('Escape'); await ensureStock(); await typeQ(''); await sleep(1500);
  const ws2 = await wrapScan(); M('«ج.م» scan (stock list, ' + 'first 100 rows)', ws2);
  atk(3, '«ج.م» and its amount stay on ONE line everywhere on the sale list (' + ws1.tot + ' prices) and the stock list (' + ws2.tot + ' prices): broken ' + (ws1.nbad + ws2.nbad), ws1.nbad === 0 && ws2.nbad === 0 && ws1.tot > 3 && ws2.tot > 50, JSON.stringify([ws1, ws2]));
  /* item 6 */
  await ev(`document.getElementById('novaPageView').scrollTop=0; return 1`); await sleep(400);
  await page.mouse.move(700, 600); let badHdr = 0, checks = 0, leak = 0;
  for (let i = 0; i < 8; i++) { await page.mouse.wheel(0, 380); await sleep(500);
    const h = await ev(`const th=[...document.querySelectorAll('.nova-prod-panel thead th')]; const rail=document.querySelector('aside.inv-rail').getBoundingClientRect(); const tr=th[0].getBoundingClientRect(); let cover=0; th.forEach(h=>{const r=h.getBoundingClientRect(); const e=document.elementFromPoint(r.left+r.width/2, r.top+r.height/2); if(!(e===h||h.contains(e))) cover++;}); const sx=document.getElementById('nxX'); const ref=sx&&sx.getClientRects().length?sx.getBoundingClientRect():rail; const gap=Math.abs(tr.top-ref.bottom)>2?1:0; /* R81: the summary strip is sticky between the rail and the header */ return {cover, gap, railB:Math.round(rail.bottom), thT:Math.round(tr.top)}`);
    checks++; if (h.cover) badHdr++; if (h.gap) leak++; if (i === 3) { M('header while scrolling', h); await shotN('80-6-scroll'); } }
  atk(5, 'while scrolling (' + checks + ' positions) the table header sits directly under the rail and no data row shows above it (covered ' + badHdr + ', rows above the header ' + leak + ')', badHdr === 0 && leak === 0, JSON.stringify([badHdr, leak]));
  /* item 7 */
  await ev(`document.getElementById('novaPageView').scrollTop=0; return 1`); await typeQ('بانادول ميجرين'); await sleep(1500);
  await clickEl('#novaRows tr .nx-reg'); await sleep(700);
  await page.locator('#nxRegIngIn').fill('باراسيتامول'); await page.locator('#nxRegIngOk').click(); await sleep(1000);
  const typed = 'ده سبب كتبته بإيدي'; await page.locator('#nxWhyIn').click(); await page.keyboard.type(typed, { delay: 20 });
  await clickEl('#nxWhy [data-nx-pre]'); await sleep(300);
  const v1 = await ev(`return document.getElementById('nxWhyIn').value`);
  atk(6, 'pressing a reason chip after typing a reason KEEPS the typed text («' + v1 + '»)', v1.indexOf(typed) === 0 && v1.length > typed.length, v1);
  await ev(`const i=document.getElementById('nxWhyIn'); i.value=''; return 1`); await clickEl('#nxWhy [data-nx-pre]'); await sleep(200);
  const v2 = await ev(`return document.getElementById('nxWhyIn').value`);
  atk(6, 'with an empty box the chip fills it («' + v2 + '»)', v2.length > 3, v2);
  await page.locator('#nxWhy [data-nx-no]').click(); await sleep(500);
}
if (run(2)) { /* ---- R80 items 3 (header ≤ 220, one-line strip, cost button in the rail) and 5 (undo chip on every screen for 20 s) ---- */
  await ensureStock(); await ev(`const i=document.getElementById('novaFilter'); if(i){ i.value=''; i.dispatchEvent(new Event('input',{bubbles:true})); } return 1`); await sleep(1500); await ev(`document.getElementById('novaPageView').scrollTop=0; return 1`); await sleep(2000);
  const hd = await ev(`const v=document.getElementById('novaPageView'); const tbl=document.querySelector('.nova-prod-panel table').getBoundingClientRect(); const rail=v.querySelector('aside.inv-rail').getBoundingClientRect(); const x=document.getElementById('nxX'); const xr=x.getBoundingClientRect(); const kids=[...x.querySelectorAll('#nxScope,#nxK>*:not(.nx-k1),#nxK .nx-k1>span')].filter(e=>e.getClientRects().length).map(e=>{const r=e.getBoundingClientRect(); return {t:e.textContent.replace(/\\s+/g,' ').trim().slice(0,26), l:r.left, r:r.right, tp:r.top, b:r.bottom}}); let ovl=0, tight=0, minGap=999; for(let i=0;i<kids.length;i++) for(let j=i+1;j<kids.length;j++){const a=kids[i],b=kids[j]; if(Math.min(a.r,b.r)-Math.max(a.l,b.l)>1 && Math.min(a.b,b.b)-Math.max(a.tp,b.tp)>1) ovl++; if(Math.abs(a.tp-b.tp)<8){ const g=Math.max(a.l,b.l)-Math.min(a.r,b.r); if(g>=0) minGap=Math.min(minGap,g); }} const ctl=[...v.querySelectorAll('button,input,select,summary,a')].filter(e=>{const r=e.getBoundingClientRect(),cs=getComputedStyle(e); return r.width>0&&r.height>0&&r.bottom<=tbl.top+2&&cs.visibility!=='hidden'}); const small=ctl.filter(e=>e.getBoundingClientRect().height<43.5).map(e=>(e.id||e.className||e.tagName).toString().slice(0,24)); const cb=document.getElementById('nxKCost'); const cr=cb&&cb.getBoundingClientRect(); const pd=document.getElementById('nxPD'); return {tableTop:Math.round(tbl.top), railB:Math.round(rail.bottom), stripH:Math.round(xr.height), controls:ctl.length, small, ovl, minGap:Math.round(minGap), cost:cb&&{w:Math.round(cr.width),h:Math.round(cr.height),inRail:cb.parentNode===v.querySelector('aside.inv-rail'),hidden:cb.hidden}, pd:pd&&{txt:pd.textContent,title:pd.title}, kids:kids.map(k=>k.t)}`);
  M('stock header', hd); await shotN('80-3-header');
  atk(2, 'the table starts at ' + hd.tableTop + 'px (target ≤ 220)', hd.tableTop <= 220, JSON.stringify(hd));
  atk(2, 'the summary strip is ONE line (' + hd.stripH + 'px), zero overlap (' + hd.ovl + '), words separated (min gap ' + hd.minGap + 'px)', hd.stripH <= 26 && hd.ovl === 0 && hd.minGap >= 6, JSON.stringify(hd));
  atk(2, 'every header control is ≥ 44 high (' + hd.controls + ' controls; small: ' + JSON.stringify(hd.small) + ') and «التكلفة» sits in the rail at ' + (hd.cost && hd.cost.h) + 'px', hd.small.length === 0 && !!hd.cost && hd.cost.h >= 44 && hd.cost.inRail && !hd.cost.hidden, JSON.stringify(hd));
  atk(2, 'the price date moved into a tooltip: «' + (hd.pd && hd.pd.title) + '»', !!hd.pd && /آخر تحديث للأسعار/.test(hd.pd.title), JSON.stringify(hd.pd));
  /* item 5: sell, then walk through other screens */
  await page.locator('[data-page="sale"]').first().click(); await sleep(1500); await page.keyboard.press('Escape'); await sleep(300);
  const typeSale = async q => { await page.locator('#mainSearchInput').click(); await page.keyboard.press('Control+A'); await page.keyboard.press('Delete'); await page.keyboard.type(q, { delay: 30 }); await sleep(1400); };
  await typeSale('ميدول'); await page.locator('#suggestionsBox .suggestion-item .sugg-primary').first().click(); await sleep(900);
  const n0 = await ev('return window.novaSales.list().length'); for (let t = 0; t < 4; t++) { const c = page.locator('#nxP_cash'); await c.click(); await sleep(150); await page.keyboard.press('Control+A'); await page.keyboard.type('500', { delay: 20 }); await sleep(350); if ((await page.locator('#btnCheckout').getAttribute('aria-disabled')) !== 'true') break; }
  await page.locator('#btnCheckout').click({ timeout: 8000 }); await page.waitForFunction(n => window.novaSales.list().length > n, n0, { timeout: 8000 }); await sleep(600);
  const t0 = Date.now();
  const chip0 = await ev(`const c=document.getElementById('nxUndoChip'); if(!c) return null; const r=c.getBoundingClientRect(); return {txt:c.textContent, w:Math.round(r.width), h:Math.round(r.height), vis:r.width>0&&r.bottom<=innerHeight&&r.top>=0}`); M('chip right after the sale', chip0);
  atk(4, 'after a sale a fixed undo chip shows «' + (chip0 && chip0.txt) + '» (≥ 44: ' + (chip0 && chip0.w) + 'x' + (chip0 && chip0.h) + ')', !!chip0 && chip0.h >= 44 && chip0.vis && /تراجع آخر بيعة/.test(chip0.txt), JSON.stringify(chip0));
  const seen = [];
  for (const pg of ['products', 'reports', 'orders']) { const ok = await page.locator('[data-page="' + pg + '"]').first().click({ timeout: 4000 }).then(() => 1).catch(() => 0); await sleep(1400); if (await page.locator('#novaApprovalCancel, [data-sa-cancel]').count()) { await page.keyboard.press('Escape'); } seen.push([pg, ok, await ev(`const c=document.getElementById('nxUndoChip'); return c?c.textContent:null`), await ev(`return document.body.dataset.activePage`)]); }
  M('chip on other screens (page, clicked, chip, active)', JSON.stringify(seen)); await shotN('80-5-other-screen');
  atk(4, 'the chip stays visible on the other screens within the 20 s (' + seen.filter(x => x[2]).length + ' of ' + seen.length + ')', seen.filter(x => x[1]).every(x => x[2]) && seen.some(x => x[1]), JSON.stringify(seen));
  const left = 22000 - (Date.now() - t0); if (left > 0) await sleep(left);
  const chip1 = await ev(`return !!document.getElementById('nxUndoChip')`);
  atk(4, 'after the 20 seconds the chip is gone (' + chip1 + ')', chip1 === false, String(chip1));
  /* pressing the chip from ANOTHER screen undoes the sale (free inside 20 s), puts the items back and shows the sale screen */
  await page.locator('[data-page="sale"]').first().click(); await sleep(1200); await ev(`const c=document.getElementById('novaSaleDone'); if(c) c.classList.remove('show'); return 1`);
  await typeSale('ميدول'); await page.locator('#suggestionsBox .suggestion-item .sugg-primary').first().click(); await sleep(900);
  const m0 = await ev('return window.novaSales.list().length'); for (let t = 0; t < 4; t++) { const c = page.locator('#nxP_cash'); await c.click(); await sleep(150); await page.keyboard.press('Control+A'); await page.keyboard.type('500', { delay: 20 }); await sleep(350); if ((await page.locator('#btnCheckout').getAttribute('aria-disabled')) !== 'true') break; }
  await page.locator('#btnCheckout').click({ timeout: 8000 }); await page.waitForFunction(n => window.novaSales.list().length > n, m0, { timeout: 8000 }); await sleep(600);
  await page.locator('[data-page="products"]').first().click(); await sleep(1500);
  const cr = await ev(`const r=document.getElementById('nxUndoChip').getBoundingClientRect(); return [r.left+r.width/2, r.top+r.height/2]`); await page.mouse.click(cr[0], cr[1]); await sleep(2500);
  const after = await ev(`const m0=${m0}; const ln=(window.novaCartLines&&window.novaCartLines())||[]; const last=window.novaSales.list().slice(-1)[0]; return {page:document.body.dataset.activePage, lines:ln.length, chip:!!document.getElementById('nxUndoChip'), voided:window.novaSales.list().filter(x=>!window.novaSales.isCancelled(x.id)).length===m0, n:window.novaSales.list().length, m0, st:last&&last.status}`);
  M('after pressing the chip from the stock screen', after);
  atk(4, 'pressing the chip from another screen undoes the last sale: ' + JSON.stringify(after), after.page === 'sale' && after.lines >= 1 && !after.chip && after.voided, JSON.stringify(after));
}
console.log('console errors:', JSON.stringify(errors.slice(0, 3)));
const bad = A.flat().filter(x => !x).length; console.log(bad ? `FAIL ${bad}` : 'ALL PASS ' + A.flat().length); await browser.close(); process.exit(bad ? 1 : 0);
