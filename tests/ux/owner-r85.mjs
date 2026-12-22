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
if (run(1)) { /* ---- R85: orders screen, real mouse ---- */
  await routePur();
  const nv = await ev(`const b=document.getElementById('novaPurchasesNav'); const r=b.getBoundingClientRect(); return [r.left+r.width/2,r.top+r.height/2]`);
  await page.mouse.click(nv[0], nv[1]); await sleep(3500); await approve('هاني').catch(() => {}); await sleep(2500);
  const fr = purFrame();
  const frOff = () => ev(`const f=[...document.querySelectorAll('iframe')].find(x=>/purchases/.test(x.src)); const r=f.getBoundingClientRect(); return [r.left,r.top]`);
  const inF = async (js, arg) => fr.evaluate(js, arg);
  const frm = async sel => { const o = await frOff(); const r = await inF(s => { const e = document.querySelector(s); if (!e || !e.getClientRects().length) return null; e.scrollIntoView({ block: 'nearest' }); const q = e.getBoundingClientRect(); return [q.left, q.top, q.width, q.height]; }, sel); return r && [o[0] + r[0], o[1] + r[1], r[2], r[3]]; };
  const fclick = async sel => { const r = await frm(sel); if (!r) return false; await page.mouse.click(r[0] + r[2] / 2, r[1] + r[3] / 2); return true; };
  const rcvRect = async () => { const o = await frOff(); const fo = await inF(() => { const f = document.getElementById('receiveFrame'); const r = f.getBoundingClientRect(); return [r.left, r.top]; }); const rf = page.frames().find(f => /embed=receiving/.test(f.url())); const r = await rf.evaluate(() => { const e = document.getElementById('rcvOk'); const q = e.getBoundingClientRect(); return [q.left, q.top, q.width, q.height, e.textContent.trim(), !!document.getElementById('nxBuild')]; }); return { rect: [o[0] + fo[0] + r[0], o[1] + fo[1] + r[1], r[2], r[3]], text: r[4], stamp: r[5], rf }; };
  const tab = async t => { await fclick('[data-shell-tab="' + t + '"]'); await sleep(2500); };
  const near = (a, b, t) => a.every((v, i) => Math.abs(v - b[i]) <= t);

  const dg = s => Number(String(s).replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[^0-9.]/g, '')) || 0;
  const rowsN = () => inF(() => document.querySelectorAll('#rows tr[data-key]').length);
  const qFirst = () => inF(() => { const e = document.querySelector('#rows tr[data-key] [data-qty-val]'); return e ? e.textContent.trim() : null; });
  const sVal = () => inF(() => document.getElementById('needsSearchInput').value);
  const addBySearch = async q => { await fclick('#needsSearchInput'); await page.keyboard.type(q, { delay: 20 }); await sleep(700); await page.keyboard.press('Enter'); await sleep(900); };
  const tgt = sel => inF(s => [...document.querySelectorAll(s)].filter(e => e.getClientRects().length).map(e => { const r = e.getBoundingClientRect(); return [Math.round(r.width * 10) / 10, Math.round(r.height * 10) / 10]; }), sel);
  const rowRect = () => inF(() => { const r = document.querySelector('#rows tr[data-key]').getBoundingClientRect(); return [r.left, r.top, r.width, r.height].map(Math.round); });
  const prepRect = () => inF(() => { const r = document.getElementById('prepareOrderBtn').getBoundingClientRect(); return [r.left, r.top, r.width, r.height].map(Math.round); });
  await addBySearch('بانادول'); await sleep(400);
  /* ======== item 5: targets ≥ 44×44 ======== */
  const t0 = { inc: await tgt('#rows tr[data-key]:first-child [data-action=qty-inc]'), dec: await tgt('#rows tr[data-key]:first-child [data-action=qty-dec]'), cmp: await tgt('#rows tr[data-key]:first-child .needs-cmp'), del: await tgt('#rows tr[data-key]:first-child .needs-trash'), qv: await tgt('#rows tr[data-key]:first-child [data-qty-val]'), clr: [] };
  await fclick('#needsSearchInput'); await page.keyboard.type('سيتا', { delay: 25 }); await sleep(800);
  t0.clr = await tgt('#needsSearchClear');
  const row0 = await rowRect();
  /* ======== item 4: with the list open the row's name / balance / price stay visible ======== */
  const vis = async () => inF(() => { const tr = document.querySelector('#rows tr[data-key]'), out = []; tr.querySelectorAll('td').forEach((td, i) => { const r = td.getBoundingClientRect(); if (!r.width) return; const x = r.left + r.width / 2, y = r.top + r.height / 2, e = document.elementFromPoint(x, y); if (!(e && (td === e || td.contains(e)))) out.push('td' + i); }); const dd = document.getElementById('needsSearchDropdown'), p = document.getElementById('needsOptsPanel'), box = e => { if (!e || e.hidden) return null; const r = e.getBoundingClientRect(); return [r.left, r.top, r.width, r.height].map(Math.round); }; const rr = tr.getBoundingClientRect(); return { covered: out, row: [rr.left, rr.top, rr.width, rr.height].map(Math.round), dd: box(dd), panel: box(p) }; });
  const v1 = await vis(); await shotN('85-4-dropdown');
  const q0 = await qFirst();
  await fclick('#rows tr[data-key]:first-child [data-action=qty-inc]'); await sleep(400);
  const q1 = await qFirst(), still = await inF(() => !document.getElementById('needsSearchDropdown').hidden);
  await fclick('#rows tr[data-key]:first-child [data-action=qty-dec]'); await sleep(400);
  const row1 = await rowRect();
  atk(3, 'search list open: the first row\'s cells (name/balance/sells/price/qty) uncovered [' + v1.covered.join(', ') + '], row ' + v1.row.join(',') + ' / list ' + (v1.dd && v1.dd.join(',')) + '; row buttons still act (' + q0 + '→' + q1 + ', list open ' + still + ')', v1.covered.length === 0 && q1 === String(dg(q0) + 1) && still, JSON.stringify(v1));
  await inF(() => { const i = document.getElementById('needsSearchInput'); i.value = ''; document.getElementById('needsSearchClear').hidden = true; document.getElementById('needsSearchDropdown').hidden = true; });
  await fclick('#needsOptsBtn'); await sleep(500);
  const v2 = await vis(); await shotN('85-4-options');
  const nB = await rowsN();
  await fclick('#rows tr[data-key]:first-child [data-action=qty-inc]'); await sleep(300);
  const q2 = await qFirst();
  await fclick('#rows tr[data-key]:first-child [data-action=qty-dec]'); await sleep(300);
  atk(3, '«خيارات» open: the first row\'s cells uncovered [' + v2.covered.join(', ') + '], row ' + v2.row.join(',') + ' / panel ' + (v2.panel && v2.panel.join(',')) + '; + works (→' + q2 + ')', v2.covered.length === 0 && dg(q2) === dg(q1), JSON.stringify(v2));
  await page.keyboard.press('Escape'); await sleep(300);
  const row2 = await rowRect();
  const ok44 = a => a.length > 0 && a.every(z => z[0] >= 44 && z[1] >= 44);
  atk(4, 'targets (w×h) — «+» ' + JSON.stringify(t0.inc) + ' «−» ' + JSON.stringify(t0.dec) + ' «قارن» ' + JSON.stringify(t0.cmp) + ' «حذف» ' + JSON.stringify(t0.del) + ' qty ' + JSON.stringify(t0.qv) + ' «×» مسح ' + JSON.stringify(t0.clr), ok44(t0.inc) && ok44(t0.dec) && ok44(t0.cmp) && ok44(t0.del) && ok44(t0.qv) && ok44(t0.clr), JSON.stringify(t0));
  await fclick('#needsSearchInput'); await page.keyboard.type('zzxq9', { delay: 25 }); await sleep(800);
  const cl2 = await tgt('[data-sugg-clear]'); await shotN('85-5-clear');
  atk(4, '«مسح البحث» in the unknown-search list is ' + JSON.stringify(cl2), ok44(cl2), '');
  await inF(() => { const i = document.getElementById('needsSearchInput'); i.value = ''; document.getElementById('needsSearchClear').hidden = true; document.getElementById('needsSearchDropdown').hidden = true; });
  atk(4, 'the first row did not move because of the bigger targets: row before/after (same height ±2): ' + row0.join(',') + ' / ' + row1.join(',') + ' / ' + row2.join(','), Math.abs(row0[3] - row1[3]) <= 2 && Math.abs(row1[3] - row2[3]) <= 2 && Math.abs(row0[1] - row2[1]) <= 2, '');
  /* ======== item 3: the undo toast is near the work area, ≥ 44 px ======== */
  const delBox = await frm('#rows tr[data-key]:first-child .needs-trash');
  await fclick('#rows tr[data-key]:first-child .needs-trash'); await sleep(700);
  const tb = await inF(() => { const t = document.getElementById('needsUndoToast'), b = document.getElementById('needsUndoBtn'); if (!t || t.hidden) return null; const r = t.getBoundingClientRect(), q = b.getBoundingClientRect(); return { toast: [r.left, r.top, r.width, r.height].map(Math.round), btn: [q.left, q.top, q.width, q.height].map(Math.round), left: (document.getElementById('needsUndoLeft') || {}).textContent }; });
  const dc = [delBox[0] + delBox[2] / 2, delBox[1] + delBox[3] / 2], bc = tb && [tb.btn[0] + tb.btn[2] / 2, tb.btn[1] + tb.btn[3] / 2];
  const dist = tb && Math.round(Math.hypot(dc[0] - bc[0], dc[1] - bc[1]));
  await shotN('85-3-toast');
  atk(2, 'undo toast: «تراجع» centre ' + (bc && bc.map(Math.round)) + ' is ' + dist + ' px from where the «حذف» was ' + dc.map(Math.round) + ' (≤ 300), button ' + (tb && tb.btn[2] + '×' + tb.btn[3]) + ', counter «' + (tb && tb.left) + '»', !!tb && dist <= 300 && tb.btn[2] >= 44 && tb.btn[3] >= 44 && /Ctrl\+Z/.test(tb.left || ''), JSON.stringify([tb, dc, dist]));
  const nAfter = await rowsN();
  await page.mouse.click(bc[0], bc[1]); await sleep(600);
  const nBack = await rowsN();
  atk(2, 'a real press on «تراجع» at that spot restores the row (rows ' + nAfter + '→' + nBack + ')', nBack === nAfter + 1, '');
  /* ======== item 1: Ctrl+Z with the search box focused ======== */
  await fclick('#rows tr[data-key]:first-child [data-qty-val]'); await page.keyboard.type('20'); await page.keyboard.press('Enter'); await sleep(500);
  const n0 = await rowsN(), qk = await qFirst();
  await fclick('#rows tr[data-key]:first-child .needs-trash'); await sleep(600);
  await fclick('#needsSearchInput'); await page.keyboard.type('سيتامول', { delay: 25 }); await sleep(600);
  await page.keyboard.press('Control+z'); await sleep(700);
  const a1 = { rows: await rowsN(), q: await qFirst(), s: await sVal() };
  atk(0, 'delete a row with qty ' + qk + ', search box focused with «سيتامول», Ctrl+Z → rows ' + n0 + '→' + a1.rows + ', qty ' + a1.q + ', search text «' + a1.s + '»', a1.rows === n0 && a1.q === qk && a1.s === 'سيتامول', JSON.stringify(a1));
  await inF(() => { const i = document.getElementById('needsSearchInput'); i.value = ''; document.getElementById('needsSearchClear').hidden = true; document.getElementById('needsSearchDropdown').hidden = true; });
  /* the same through the browser's own undo command (what a real Ctrl+Z becomes in a text box) */
  const cdp = await page.context().newCDPSession(page);
  await fclick('#rows tr[data-key]:first-child .needs-trash'); await sleep(600);
  await fclick('#needsSearchInput'); await page.keyboard.type('abc', { delay: 40 }); await sleep(400);
  await cdp.send('Input.dispatchKeyEvent', { type: 'rawKeyDown', modifiers: 2, key: 'z', code: 'KeyZ', windowsVirtualKeyCode: 90, commands: ['undo'] });
  await cdp.send('Input.dispatchKeyEvent', { type: 'keyUp', modifiers: 2, key: 'z', code: 'KeyZ', windowsVirtualKeyCode: 90 }); await sleep(700);
  const a2 = { rows: await rowsN(), q: await qFirst(), s: await sVal() };
  atk(0, 'same with the browser\'s native undo command: rows ' + n0 + '→' + a2.rows + ', qty ' + a2.q + ', search text «' + a2.s + '»', a2.rows === n0 && a2.q === qk && a2.s === 'abc', JSON.stringify(a2));
  /* outside the window: normal text undo */
  await fclick('#rows tr[data-key]:first-child .needs-trash'); await sleep(20700);
  const nOut = await rowsN();
  await fclick('#needsSearchInput'); await page.keyboard.type('xyz', { delay: 40 }); await sleep(300);
  const sBefore = await sVal();
  await page.keyboard.press('Control+z'); await sleep(600);
  const a3 = { rows: await rowsN(), s: await sVal(), toast: await inF(() => !document.getElementById('needsUndoToast').hidden) };
  atk(0, 'after the 20 s window (R87), Ctrl+Z is the normal text undo («' + sBefore + '» → «' + a3.s + '») and the deleted row stays deleted (rows ' + nOut + '→' + a3.rows + ')', a3.s !== sBefore && a3.rows === nOut && !a3.toast, JSON.stringify([sBefore, a3, nOut]));
  await inF(() => { const i = document.getElementById('needsSearchInput'); i.value = ''; document.getElementById('needsSearchClear').hidden = true; document.getElementById('needsSearchDropdown').hidden = true; });
  /* ======== item 6: confirm closer; same box on three tabs; zero motion; end of the work reads as finished ======== */
  let g = 0; while ((await rowsN()) > 1 && g++ < 8) { await fclick('#rows tr[data-key]:first-child .needs-trash'); await sleep(450); }
  if ((await rowsN()) === 0) { await addBySearch('بانادول'); }
  await sleep(600);
  const one = await inF(() => { const rows = [...document.querySelectorAll('#rows tr[data-key]')], last = rows[rows.length - 1].getBoundingClientRect(), b = document.getElementById('prepareOrderBtn').getBoundingClientRect(), m = document.getElementById('needsMain').getBoundingClientRect(), mk = document.getElementById('needsEnd'); const mr = mk && mk.getBoundingClientRect(); return { rowsN: rows.length, lastBottom: Math.round(last.bottom), btnTop: Math.round(b.top), gap: Math.round(b.top - last.bottom), cardBottom: Math.round(document.getElementById('needsTableWrap').getBoundingClientRect().bottom), vh: innerHeight, blankBelowCard: Math.round(innerHeight - document.getElementById('needsTableWrap').getBoundingClientRect().bottom), endMark: mr ? [Math.round(mr.left), Math.round(mr.top), Math.round(mr.width), Math.round(mr.height)] : null, endTxt: mk ? mk.textContent.trim() : null }; });
  M('one row', one); await shotN('85-6-one-row');
  atk(5, 'one row: gap last-row-bottom → confirm top = ' + one.gap + ' px (≤ 64); card ends ' + one.cardBottom + ', blank page below ' + one.blankBelowCard + ' px; end marker ' + JSON.stringify(one.endMark) + ' «' + one.endTxt + '»', one.rowsN === 1 && one.gap <= 64 && one.gap >= 0, JSON.stringify(one));
  atk(5, 'the empty area is announced: a one-line end-of-list marker sits directly under the card (≤ 40 px) with text', !!one.endMark && one.endMark[1] - one.cardBottom <= 40 && one.endMark[1] - one.cardBottom >= 0 && /تمام|كل الطلب|آخر/.test(one.endTxt || ''), '');
  const p1 = await prepRect();
  await addBySearch('بانادول'); await sleep(500);
  const p2 = await prepRect();
  await fclick('#rows tr[data-key]:first-child .needs-trash'); await sleep(700);
  const p3 = await prepRect();
  atk(5, 'adding then deleting a line: confirm ' + p1 + ' / ' + p2 + ' / ' + p3 + ' (moves 0)', near(p1, p2, 0) && near(p1, p3, 0), '');
  await fclick('#needsSearchInput'); await page.keyboard.type('سيتا', { delay: 25 }); await sleep(700);
  const p4 = await prepRect(); await page.keyboard.press('Escape'); await sleep(300);
  atk(5, 'opening the search list does not move the confirm (' + p4 + ')', near(p1, p4, 0), '');
  const cN = p1;
  await tab('receive'); const rc = await rcvRect();
  const rm = await rc.rf.evaluate(() => { const d = document.getElementById('rcvDate').closest('label').getBoundingClientRect(), m = document.getElementById('rcvMissing').getBoundingClientRect(), r = document.getElementById('rcvOk').getBoundingClientRect(); return { dateBottom: Math.round(d.bottom), missTop: Math.round(m.top), missBottom: Math.round(m.bottom), okTop: Math.round(r.top) }; });
  atk(5, 'receive side: the date field ends at ' + rm.dateBottom + ', the reason line is ' + rm.missTop + '–' + rm.missBottom + ', the button starts ' + rm.okTop + ' (no overlap)', rm.dateBottom <= rm.okTop + 1 && (rm.missBottom <= rm.okTop + 1 || rm.missTop >= rm.okTop + 43), JSON.stringify(rm));
  /* seed one invoice so the history tab has its side column with totals */
  await inF(() => { localStorage.setItem('nova-rx-receipts-v1', JSON.stringify([{ id: 'RCV-R85', supplier: 'أوميت', invoice: 'R85-1', date: '2026-12-20', at: '2026-12-20T10:00:00', lines: [{ key: 'k1', name: 'بانادول 24حبة', qty: 5, cost: 9, code: 'k1' }] }])); });
  await tab('history'); await sleep(1500);
  const cH = await frm('#purHistNewBtn');
  atk(5, 'the confirm box (x,y,w,h): طلب ' + cN + ' / استلام ' + rc.rect.map(Math.round) + ' / سجل الفواتير ' + (cH && cH.map(Math.round)) + ' — within 4 px', near(cN, rc.rect, 4) && !!cH && near(cN, cH, 4), JSON.stringify([cN, rc.rect, cH]));
  /* ======== item 2: history tab — reason inside the column, totals readable, nothing overlaps ======== */
  const h = await inF(() => { const g = e => { if (!e) return null; const r = e.getBoundingClientRect(); return [r.left, r.top, r.width, r.height].map(Math.round); }; const why = document.getElementById('purCornerWhy'), c = document.getElementById('purCorner'), sum = document.querySelector('.pur-hist-sum'), side = document.querySelector('.pur-hist-side'), btn = document.getElementById('purHistNewBtn'); const cov = []; if (sum) sum.querySelectorAll('b, small, span').forEach(e => { const r = e.getBoundingClientRect(); if (!r.width) return; const el = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); if (!(el && (e === el || e.contains(el) || el.contains(e)))) cov.push((e.textContent || '').trim().slice(0, 14)); }); const inter = (a, b) => a && b && !(a[0] + a[2] <= b[0] || b[0] + b[2] <= a[0] || a[1] + a[3] <= b[1] || b[1] + b[3] <= a[1]); const sr = g(sum), cr = g(c); return { why: g(why), whyTxt: why && why.textContent, whyOverflow: why ? why.scrollWidth - why.clientWidth : null, corner: cr, side: g(side), sum: sr, sumTxt: sum && sum.innerText.replace(/\s+/g, ' ').trim(), covered: cov, overlap: inter(sr, cr), btn: g(btn) }; });
  await shotN('85-2-history');
  const inside = h.why && h.side && h.why[0] >= h.side[0] - 1 && h.why[0] + h.why[2] <= h.side[0] + h.side[2] + 1;
  atk(1, 'history: reason «' + h.whyTxt + '» inside the column (overflow ' + h.whyOverflow + ' px; ' + (h.why && h.why.join(',')) + ' vs column ' + (h.side && h.side.join(',')) + '), totals card ' + (h.sum && h.sum.join(',')) + ' «' + h.sumTxt + '», covered parts [' + h.covered.join(', ') + '], overlaps the corner: ' + h.overlap, !!inside && h.whyOverflow <= 0 && h.covered.length === 0 && !h.overlap && /45/.test(h.sumTxt || '') && /الفواتير/.test(h.sumTxt || ''), JSON.stringify(h));
  await inF(() => localStorage.removeItem('nova-rx-receipts-v1'));
}
console.log('console errors:', JSON.stringify(errors.slice(0, 3)));
const bad = A.flat().filter(x => !x).length; console.log(bad ? `FAIL ${bad}` : 'ALL PASS ' + A.flat().length); await browser.close(); process.exit(bad ? 1 : 0);
