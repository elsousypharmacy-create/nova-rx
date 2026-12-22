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
if (run(1)) { /* ---- R81 items 1 («ج.م» in the stock table, default + all columns), 3 (reason chips append), 4 (sale-search buttons inside the list) ---- */
  const clickEl = async sel => { const q = await ev(`const b=document.querySelector(${JSON.stringify(sel)}); if(!b) return null; b.scrollIntoView({block:'center',behavior:'instant'}); return 1`); if (!q) return false; await sleep(350); const r = await ev(`const r=document.querySelector(${JSON.stringify(sel)}).getBoundingClientRect(); return [r.left+r.width/2, r.top+r.height/2]`); await page.mouse.click(r[0], r[1]); return true; };
  /* item 1 */
  await ensureStock(); await ev(`const i=document.getElementById('novaFilter'); if(i){ i.value=''; i.dispatchEvent(new Event('input',{bubbles:true})); } return 1`); await sleep(2800);
  const scan = () => ev(`const out=[]; document.querySelectorAll('#novaRows td.pc-price').forEach(td=>{ const rg=document.createRange(); rg.selectNodeContents(td); const tops=new Set([...rg.getClientRects()].filter(q=>q.width>0).map(q=>Math.round(q.top/3))); out.push({l:tops.size, over:td.scrollWidth>td.clientWidth+1, w:Math.round(td.getBoundingClientRect().width), t:td.textContent.trim()}); }); const bad=out.filter(x=>x.l>1||x.over); const three=out.filter(x=>/^\\d{3}[.,]/.test(x.t)).length; return {n:out.length, nb:bad.length, bad:bad.slice(0,4), three, minW:Math.min(...out.map(x=>x.w))}`);
  const s1 = await scan(); M('price cells, default columns', s1);
  await ev(`const r=[...document.querySelectorAll('#novaRows tr')].find(x=>/120\\.00/.test(x.textContent)); if(r) r.scrollIntoView({block:'center',behavior:'instant'}); return 1`); await sleep(400); await shotN('81-1-prices-default');
  atk(0, 'default columns: ' + s1.n + ' price cells on the page (' + s1.three + ' with 3 digits, narrowest ' + s1.minW + 'px): broken ' + s1.nb, s1.n > 50 && s1.three >= 5 && s1.nb === 0, JSON.stringify(s1));
  const cb = await ev(`const b=document.getElementById('nxColsBtn'); if(!b) return null; b.scrollIntoView({block:'center',behavior:'instant'}); const r=b.getBoundingClientRect(); return [r.left+r.width/2,r.top+r.height/2]`);
  if (cb) { await ev(`window.scrollTo(0,0); const v=document.getElementById('novaPageView'); if(v) v.scrollTop=0; return 1`); await sleep(500); const cb2 = await ev(`const r=document.getElementById('nxColsBtn').getBoundingClientRect(); return [r.left+r.width/2,r.top+r.height/2]`); await page.mouse.click(cb2[0], cb2[1]); await sleep(500);
    const boxes = await ev(`return [...document.querySelectorAll('.nx-xcm input[type=checkbox]')].map(i=>{const r=i.getBoundingClientRect(); return [r.left+r.width/2,r.top+r.height/2,i.checked]})`);
    for (const q of boxes) { if (!q[2]) { await page.mouse.click(q[0], q[1]); await sleep(300); } }
    await page.keyboard.press('Escape'); await page.mouse.click(5, 500); await sleep(3000); }
  const s2 = await scan(); M('price cells, ALL optional columns on', s2);
  await ev(`const r=[...document.querySelectorAll('#novaRows tr')].find(x=>/120\\.00/.test(x.textContent)); if(r) r.scrollIntoView({block:'center',behavior:'instant'}); return 1`); await sleep(500); await shotN('81-1-prices-allcols');
  atk(0, 'all optional columns on: ' + s2.n + ' price cells (' + s2.three + ' with 3 digits, narrowest ' + s2.minW + 'px): broken ' + s2.nb, s2.n > 50 && s2.three >= 5 && s2.nb === 0, JSON.stringify(s2));
  /* back to the default columns for the next checks */
  const cb3 = await ev(`window.scrollTo(0,0); const v=document.getElementById('novaPageView'); if(v) v.scrollTop=0; const b=document.getElementById('nxColsBtn'); const r=b.getBoundingClientRect(); return [r.left+r.width/2,r.top+r.height/2]`); await sleep(400);
  const cb4 = await ev(`const r=document.getElementById('nxColsBtn').getBoundingClientRect(); return [r.left+r.width/2,r.top+r.height/2]`); await page.mouse.click(cb4[0], cb4[1]); await sleep(500);
  const bx2 = await ev(`return [...document.querySelectorAll('.nx-xcm input[type=checkbox]')].map(i=>{const r=i.getBoundingClientRect(); return [r.left+r.width/2,r.top+r.height/2,i.checked]})`);
  for (const q of bx2) { if (q[2]) { await page.mouse.click(q[0], q[1]); await sleep(300); } }
  await page.keyboard.press('Escape'); await page.mouse.click(5, 500); await sleep(1500);
  /* item 4 */
  await page.locator('[data-page="sale"]').first().click(); await sleep(1500); await page.keyboard.press('Escape'); await sleep(300);
  for (const q of ['بانادول ميجرين', 'بانادول', 'زززقققس']) {
    await page.locator('#mainSearchInput').click(); await page.keyboard.press('Control+A'); await page.keyboard.press('Delete'); await page.keyboard.type(q, { delay: 30 }); await sleep(2200);
    await ev(`const b=document.getElementById('suggestionsBox'); b.scrollTop=b.scrollHeight; return 1`); await sleep(400);
    const lb = await ev(`const b=document.getElementById('suggestionsBox'); const br=b.getBoundingClientRect(), cs=getComputedStyle(b); const vis=e=>{const r=e.getBoundingClientRect(); return r.width>0&&r.height>0}; const items=[...b.querySelectorAll('.suggestion-item')]; const out=[]; let ovl=0; items.forEach(it=>{ const ir=it.getBoundingClientRect(); const bs=[...it.querySelectorAll('button,.nx-ra,.nx-strip')].filter(vis); const rs=bs.map(x=>x.getBoundingClientRect()); rs.forEach((r,i)=>{ if(r.bottom>ir.bottom-3||r.top<ir.top-1) out.push('item:'+(bs[i].textContent.trim().slice(0,14))); for(let j=i+1;j<rs.length;j++){ const o=rs[j]; if(Math.min(r.right,o.right)-Math.max(r.left,o.left)>1 && Math.min(r.bottom,o.bottom)-Math.max(r.top,o.top)>1) ovl++; } }); const pr=it.querySelector('.sugg-primary'); if(pr){ const tw=document.createTreeWalker(pr,NodeFilter.SHOW_TEXT); let n; while(n=tw.nextNode()){ if(!n.textContent.trim()) continue; const rg=document.createRange(); rg.selectNodeContents(n); [...rg.getClientRects()].forEach(t=>rs.forEach(r=>{ if(Math.min(t.right,r.right)-Math.max(t.left,r.left)>2 && Math.min(t.bottom,r.bottom)-Math.max(t.top,r.top)>2) ovl++; })); } } }); const sb=document.getElementById('novaShortageBtn'); let sbIn=null; if(sb){ const r=sb.getBoundingClientRect(); sbIn=r.top>=br.top&&r.bottom<=br.bottom+0.5&&r.left>=br.left&&r.right<=br.right; } const all=[...b.querySelectorAll('button,.nx-ra,.nx-strip')].filter(vis).map(x=>x.getBoundingClientRect()); const outBox=all.filter(r=>r.bottom>br.bottom+0.5).length; return {items:items.length, boxH:Math.round(br.height), boxB:Math.round(br.bottom), vh:innerHeight, out, ovl, sbIn, outBox, hasSb:!!sb}`);
    M('search «' + q + '» list', lb); await shotN('81-4-' + (q === 'بانادول' ? 'panadol' : q === 'زززقققس' ? 'nores-footer' : 'migraine'));
    atk(3, 'search «' + q + '» (' + lb.items + ' items): every button/pill sits inside its item and inside the list box (outside the list: ' + lb.outBox + '), no overlap (' + lb.ovl + ')' + (lb.hasSb ? '; «سجّل نقص» (footer button) fully inside the list: ' + lb.sbIn : ''), (lb.items >= 1 || lb.hasSb) && lb.out.length === 0 && lb.ovl === 0 && lb.outBox === 0 && (!lb.hasSb || lb.sbIn), JSON.stringify(lb));
  }
  await page.keyboard.press('Escape'); await page.locator('#mainSearchInput').click(); await page.keyboard.press('Control+A'); await page.keyboard.press('Delete'); await sleep(500);
  /* item 3: the real return dialog (invoice → «مرتجع») */
  const sid = await ev(`const l=window.novaSales.list(); const s=l.filter(x=>!window.novaSales.isCancelled(x.id)).slice(-1)[0]; return s?s.id:null`);
  if (!sid) { /* make one sale */
    await page.locator('#mainSearchInput').click(); await page.keyboard.type('ميدول', { delay: 30 }); await sleep(1500); await page.locator('#suggestionsBox .suggestion-item .sugg-primary').first().click(); await sleep(900);
    const n0 = await ev('return window.novaSales.list().length'); for (let t = 0; t < 4; t++) { const c = page.locator('#nxP_cash'); await c.click(); await sleep(150); await page.keyboard.press('Control+A'); await page.keyboard.type('500', { delay: 20 }); await sleep(350); if ((await page.locator('#btnCheckout').getAttribute('aria-disabled')) !== 'true') break; }
    await page.locator('#btnCheckout').click({ timeout: 8000 }); await page.waitForFunction(n => window.novaSales.list().length > n, n0, { timeout: 8000 }); await sleep(900); }
  const sid2 = await ev(`const l=window.novaSales.list(); const s=l.filter(x=>!window.novaSales.isCancelled(x.id)).slice(-1)[0]; return s?s.id:null`);
  await ev(`const c=document.getElementById('novaSaleDone'); if(c) c.classList.remove('show'); return 1`);
  const iv = await ev(`const b=document.getElementById('nxInvBtn'); if(!b) return null; const r=b.getBoundingClientRect(); return [r.left+r.width/2,r.top+r.height/2]`); M('invoices tab', iv); if (iv) await page.mouse.click(iv[0], iv[1]); await sleep(1200); if (await page.locator('#novaSaUser').isVisible().catch(() => false)) { await approve('هاني'); await sleep(1500); }
  M('return buttons', await ev(`return JSON.stringify({sid:${JSON.stringify(sid2)}, page:document.body.dataset.activePage, btns:[...document.querySelectorAll('[data-return]')].map(b=>b.getAttribute('data-return')).slice(0,6), sales:window.novaSales.list().map(x=>x.id).slice(-4)})`));
  const okRet = await clickEl('[data-return="' + sid2 + '"]'); await sleep(800);
  const manual = 'سبب يدوي للاختبار';
  if (okRet) { await page.locator('#novaRetReason').click(); await page.keyboard.type(manual, { delay: 20 }); await clickEl('[data-ret-chip]'); await sleep(300); }
  const rv = okRet ? await ev(`return document.getElementById('novaRetReason').value`) : '';
  const chipTxt = okRet ? await ev(`return document.querySelector('[data-ret-chip]').textContent.trim()`) : '';
  M('return reason after typing + chip', rv);
  atk(2, 'return dialog: typed «' + manual + '» + chip «' + chipTxt + '» → «' + rv + '» (both present, nothing wiped)', okRet && rv.indexOf(manual) === 0 && rv.indexOf(chipTxt) > manual.length, rv);
  if (okRet) { await clickEl('[data-ret-chip]:nth-of-type(2)'); await sleep(300); const rv2 = await ev(`return document.getElementById('novaRetReason').value`); const c2 = await ev(`return document.querySelector('[data-ret-chip]:nth-of-type(2)').textContent.trim()`);
    atk(2, 'a second chip adds too («' + rv2 + '»); the typed text is still first', rv2.indexOf(manual) === 0 && rv2.indexOf(c2) > 0, rv2);
    await ev(`const r=document.getElementById('novaRetReason'); r.value=''; return 1`); await clickEl('[data-ret-chip]'); await sleep(200); const rv3 = await ev(`return document.getElementById('novaRetReason').value`);
    atk(2, 'with an empty box the chip fills it («' + rv3 + '»)', rv3.length > 2 && rv3 === chipTxt, rv3);
    await page.keyboard.press('Escape'); await ev(`const c=document.querySelector('.nova-return-overlay [data-ret-close], .nova-return-overlay #novaRetCancel, .nova-return-overlay .nova-ic-close'); if(c) c.click(); else {const o=document.querySelector('.nova-return-overlay'); if(o) o.remove();} return 1`); await sleep(500); }
  /* the shared reason dialog (discount / adjustment / register ingredient / archive …) — one real flow */
  await ensureStock(); await ev(`const i=document.getElementById('novaFilter'); if(i){ i.value='بانادول ميجرين'; i.dispatchEvent(new Event('input',{bubbles:true})); } return 1`); await sleep(2000);
  const okReg = await clickEl('#novaRows tr .nx-reg'); await sleep(700);
  if (okReg) { await page.locator('#nxRegIngIn').fill('باراسيتامول'); await page.locator('#nxRegIngOk').click(); await sleep(1000);
    await page.locator('#nxWhyIn').click(); await page.keyboard.type(manual, { delay: 20 }); await clickEl('#nxWhy [data-nx-pre]'); await sleep(300); }
  const wv = okReg ? await ev(`return document.getElementById('nxWhyIn').value`) : '';
  const wc = okReg ? await ev(`return document.querySelector('#nxWhy [data-nx-pre]').textContent.trim()`) : '';
  atk(2, 'shared reason dialog (register ingredient; same dialog serves discount / adjust / archive / merge): typed + chip → «' + wv + '»', okReg && wv.indexOf(manual) === 0 && wv.indexOf(wc) > manual.length, wv);
  if (okReg) { await page.locator('#nxWhy [data-nx-no]').click(); await sleep(500); }
}
if (run(2)) { /* ---- R81 items 2 (undo chip ≥ 44 and not on a data row), 5 (sale offers / points boxes: one line, complete), 6 (stock summary: separators, sticky, table start ≤ 220) ---- */
  const typeSale = async q => { await page.locator('#mainSearchInput').click(); await page.keyboard.press('Control+A'); await page.keyboard.press('Delete'); if (q) await page.keyboard.type(q, { delay: 30 }); await sleep(1400); };
  /* item 5 first: the sale screen at rest */
  await page.locator('[data-page="sale"]').first().click(); await sleep(1800); await page.keyboard.press('Escape'); await sleep(400);
  const hm = await ev(`const h=document.getElementById('nxHome'); if(!h||h.hidden) return null; const hr=h.getBoundingClientRect(); const sp=[...h.querySelectorAll('.nx-hm')].map(e=>{ const rg=document.createRange(); rg.selectNodeContents(e); const tops=new Set([...rg.getClientRects()].filter(q=>q.width>0).map(q=>Math.round(q.top/3))); const r=e.getBoundingClientRect(); return {t:e.textContent.trim().slice(0,40), lines:tops.size, h:Math.round(r.height), clipped:e.scrollWidth>e.clientWidth+1, inH:r.right<=hr.right+1&&r.left>=hr.left-1, bottom:Math.round(r.bottom)}; }); return {n:sp.length, sp, hb:Math.round(hr.bottom), vh:innerHeight, hh:Math.round(hr.height)}`);
  M('offers / points boxes', hm); await shotN('81-5-sale');
  atk(4, 'sale screen: offers + points boxes are ONE line each and complete (' + (hm && hm.sp.map(x => x.lines + 'L/' + x.h + 'px').join(', ')) + '), bottom ' + (hm && hm.hb) + ' ≤ ' + (hm && hm.vh), !!hm && hm.n >= 2 && hm.sp.every(x => x.lines === 1 && !x.clipped && x.inH) && hm.hb <= hm.vh, JSON.stringify(hm));
  /* a sale, then the chip over the stock table */
  await typeSale('ميدول'); await page.locator('#suggestionsBox .suggestion-item .sugg-primary').first().click(); await sleep(900);
  const n0 = await ev('return window.novaSales.list().length'); for (let t = 0; t < 4; t++) { const c = page.locator('#nxP_cash'); await c.click(); await sleep(150); await page.keyboard.press('Control+A'); await page.keyboard.type('500', { delay: 20 }); await sleep(350); if ((await page.locator('#btnCheckout').getAttribute('aria-disabled')) !== 'true') break; }
  await page.locator('#btnCheckout').click({ timeout: 8000 }); await page.waitForFunction(n => window.novaSales.list().length > n, n0, { timeout: 8000 }); await sleep(700);
  const t0 = Date.now();
  const onSale = await ev(`const c=document.getElementById('nxUndoChip'); if(!c) return null; const r=c.getBoundingClientRect(); const h=document.getElementById('nxHome'); const hr=h&&!h.hidden?h.getBoundingClientRect():null; const ov=hr&&Math.min(r.right,hr.right)-Math.max(r.left,hr.left)>1&&Math.min(r.bottom,hr.bottom)-Math.max(r.top,hr.top)>1; return {w:Math.round(r.width),h:Math.round(r.height),left:Math.round(r.left),top:Math.round(r.top),overHome:!!ov}`);
  M('chip on the sale screen', onSale); await shotN('81-2-chip-sale');
  const nav = await ev(`const b=document.querySelector('.nova-tab[data-page="products"]'); const r=b.getBoundingClientRect(); return [r.left+r.width/2,r.top+r.height/2]`); await page.mouse.click(nav[0], nav[1]); await sleep(2800);
  const ck = () => ev(`const c=document.getElementById('nxUndoChip'), band=document.getElementById('nxUndoBand'); if(!c) return null; const r=c.getBoundingClientRect(), br=band?band.getBoundingClientRect():null; const rows=[...document.querySelectorAll('#novaRows tr')].map(x=>x.getBoundingClientRect()).filter(q=>q.height>0); const rowHit=rows.filter(q=>Math.min(q.right,r.right)-Math.max(q.left,r.left)>1&&Math.min(q.bottom,r.bottom)-Math.max(q.top,r.top)>1).length; const bandRows=br?[...document.querySelectorAll('#novaRows tr')].map(x=>[x.getBoundingClientRect(),x]).filter(([q])=>q.height>0&&q.bottom>br.top+2&&q.top<br.bottom-1&&q.bottom<=innerHeight+1).map(([q,x])=>Math.round(q.top)+'-'+Math.round(q.bottom)+' '+x.className+' '+x.textContent.trim().slice(0,20)):[]; const bandHit=br?rows.filter(q=>q.bottom>br.top+2&&q.top<br.bottom-1&&q.bottom<=innerHeight+1).length:0; const more=document.querySelector('.nova-stock-more-bar'); let moreHit=false; if(more){const m=more.getBoundingClientRect(); moreHit=m.bottom>br.top+1&&m.top<br.bottom;} return {bandRows,w:Math.round(r.width),h:Math.round(r.height),top:Math.round(r.top),bottom:Math.round(r.bottom),vh:innerHeight,band:br&&[Math.round(br.top),Math.round(br.height)],rowHit,bandHit,moreHit,txt:c.textContent}`);
  const top0 = await ck(); M('chip over the stock screen, scrolled to the top', top0); await shotN('81-2-chip-stock-top');
  await page.mouse.move(700, 400); await page.keyboard.press('End'); await sleep(1500); await ev(`window.scrollTo(0, document.documentElement.scrollHeight); const v=document.getElementById('novaPageView'); if(v) v.scrollTo({top:v.scrollHeight,behavior:'instant'}); return 1`); await sleep(2200);
  const bot = await ck(); M('chip over the stock screen, scrolled to the END of the page', bot); await shotN('81-2-chip-stock-end');
  atk(1, 'undo chip is ' + (top0 && top0.w) + 'x' + (top0 && top0.h) + 'px (≥ 44) on the stock screen and ' + (onSale && onSale.w) + 'x' + (onSale && onSale.h) + ' on the sale screen (no overlap with the offers strip: ' + (onSale && !onSale.overHome) + ')', !!top0 && top0.h >= 44 && top0.w >= 44 && !!onSale && onSale.h >= 44 && !onSale.overHome, JSON.stringify([top0, onSale]));
  atk(1, 'at the end of the stock page no data row (' + (bot && bot.rowHit) + '), row under the bottom band (' + (bot && bot.bandHit) + ') or the «عرض المزيد» bar (' + (bot && bot.moreHit) + ') is covered', !!bot && bot.rowHit === 0 && bot.bandHit === 0 && !bot.moreHit, JSON.stringify(bot));
  const left = 21000 - (Date.now() - t0); if (left > 0) await sleep(left);
  /* item 6: the stock summary strip */
  await ev(`window.scrollTo(0,0); const v=document.getElementById('novaPageView'); if(v) v.scrollTop=0; return 1`); await sleep(1200);
  const st0 = await ev(`const x=document.getElementById('nxX'), tb=document.querySelector('.nova-prod-panel table'); const tr=tb.getBoundingClientRect(); const xr=x.getBoundingClientRect(); const kids=[...x.querySelectorAll('#nxScope,#nxK>*:not(.nx-k1),#nxK .nx-k1>span')].filter(e=>e.getClientRects().length); const rs=kids.map(e=>{const r=e.getBoundingClientRect(); const cs=getComputedStyle(e); return {t:e.textContent.replace(/\\\\s+/g,' ').trim().slice(0,22), l:r.left, r:r.right, tp:r.top, bd:cs.borderInlineStartWidth, pd:cs.paddingInlineStart}}); let minGap=999, noSep=0; for(let i=0;i<rs.length;i++){ const a=rs[i]; if(i>0 && a.bd==='0px') noSep++; for(let j=i+1;j<rs.length;j++){ const b=rs[j]; if(Math.abs(a.tp-b.tp)<8){ const g=Math.max(a.l,b.l)-Math.min(a.r,b.r); if(g>=0) minGap=Math.min(minGap,g); } } } return {tableTop:Math.round(tr.top), stripH:Math.round(xr.height), n:rs.length, noSep, minGap:Math.round(minGap), txt:x.textContent.replace(/\\\\s+/g,' ').trim().slice(0,200)}`);
  M('stock summary at rest', st0); await shotN('81-6-summary-rest');
  atk(5, 'stock summary: ' + st0.n + ' segments, each (but the first) after a visible separator line (without: ' + st0.noSep + '), nearest segments ' + st0.minGap + 'px apart, strip ' + st0.stripH + 'px; table starts at ' + st0.tableTop + 'px (≤ 220)', st0.noSep <= 1 && st0.minGap >= 8 && st0.stripH <= 28 && st0.tableTop <= 220, JSON.stringify(st0));
  await page.mouse.move(700, 500); for (let i = 0; i < 6; i++) { await page.mouse.wheel(0, 420); await sleep(200); } await sleep(900);
  const st1 = await ev(`const x=document.getElementById('nxX'); const xr=x.getBoundingClientRect(); const rail=document.querySelector('aside.inv-rail').getBoundingClientRect(); const th=document.querySelector('.nova-prod-panel thead th').getBoundingClientRect(); const e=document.elementFromPoint(xr.left+xr.width/2, xr.top+xr.height/2); const sc=document.getElementById('nxScope'); const kr=sc?sc.getBoundingClientRect():null; const vis=xr.height>10&&xr.top>=0&&xr.bottom<=innerHeight; let covered=0; [...x.querySelectorAll('#nxScope,#nxK>*:not(.nx-k1),#nxK .nx-k1>span')].filter(q=>q.getClientRects().length).forEach(q=>{ const r=q.getBoundingClientRect(); const f=document.elementFromPoint(r.left+r.width/2, r.top+r.height/2); if(!(f===q||q.contains(f))) covered++; }); return {vis, stripTop:Math.round(xr.top), railB:Math.round(rail.bottom), stripB:Math.round(xr.bottom), thTop:Math.round(th.top), gapRailStrip:Math.round(xr.top-rail.bottom), gapStripTh:Math.round(th.top-xr.bottom), covered, h:Math.round(xr.height), fs:getComputedStyle(x.querySelector('#nxScope')||x).fontSize, txt:x.textContent.replace(/\\\\s+/g,' ').trim().slice(0,90)}`);
  M('stock summary after scrolling', st1); await shotN('81-6-summary-scrolled');
  atk(5, 'after scrolling the compact summary stays visible and readable (' + st1.fs + ', ' + st1.h + 'px) right under the rail (gap ' + st1.gapRailStrip + ') with the table header right under it (gap ' + st1.gapStripTh + '), nothing covers its text (' + st1.covered + ')', st1.vis && Math.abs(st1.gapRailStrip) <= 3 && Math.abs(st1.gapStripTh) <= 3 && st1.covered === 0, JSON.stringify(st1));
}
console.log('console errors:', JSON.stringify(errors.slice(0, 3)));
const bad = A.flat().filter(x => !x).length; console.log(bad ? `FAIL ${bad}` : 'ALL PASS ' + A.flat().length); await browser.close(); process.exit(bad ? 1 : 0);
