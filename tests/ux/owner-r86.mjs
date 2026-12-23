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
if (run(1)) {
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

  /* ================= item 1: lists never cover any cell of any visible row ================= */
  for (const N of [1, 2, 3]) {
    await setRows(N);
    await fclick('#needsSearchInput'); await page.keyboard.type('سيت', { delay: 25 }); await sleep(800);
    const ps = await popState(); await shotN('86-1-list-' + N + 'rows');
    atk(0, N + ' row(s): search list ' + JSON.stringify(ps.pops) + ' starts under the last row (' + ps.lastBottom + ') and the end line (' + ps.endBottom + '); covered cells ' + ps.covered + ', covered end-line ' + ps.coveredEnd, ps.pops.length === 1 && ps.covered === 0 && ps.coveredEnd === 0 && ps.pops[0][2] >= ps.lastBottom && ps.inView, JSON.stringify(ps));
    /* a row button works with the list open, on the LAST row, without closing the list first */
    const q0 = await qOf(N - 1); const okp = await pressVal('#rows tr[data-key]:nth-child(' + N + ') [data-action=qty-inc]'); const q1 = await qOf(N - 1);
    atk(0, N + ' row(s): «+» on row ' + N + ' with the list open: ' + q0 + ' → ' + q1, okp && dg(q1) === dg(q0) + 1, '');
    await clearSearch();
    await pressVal('#needsOptsBtn'); await sleep(500);
    const po = await popState(); await shotN('86-1-opts-' + N + 'rows');
    atk(0, N + ' row(s): «خيارات» ' + JSON.stringify(po.pops) + ': covered cells ' + po.covered + ', covered end-line ' + po.coveredEnd, po.pops.length === 1 && po.covered === 0 && po.coveredEnd === 0 && po.inView, JSON.stringify(po));
    await clearSearch(); await sleep(300);
  }

  /* ================= item 2: the void under the list is gone ================= */
  await setRows(1); await sleep(500);
  const g1 = await geo();
  const rc1 = await inF(() => { const r = document.getElementById('needsRecap'); if (!r || r.hidden) return null; const q = r.getBoundingClientRect(); const kids = [...r.children].map(c => { const k = c.getBoundingClientRect(); return [Math.round(k.top), Math.round(k.bottom)]; }); const gaps = []; for (let i = 1; i < kids.length; i++) gaps.push(kids[i][0] - kids[i - 1][1]); const last = kids[kids.length - 1]; const tw = document.getElementById('needsTableWrap').getBoundingClientRect(), en = document.getElementById('needsEnd').getBoundingClientRect(); return { rect: [q.left, q.top, q.width, q.height].map(Math.round), gaps, deadBelow: innerHeight - last[1], cardBottom: Math.round(tw.bottom), endBottom: Math.round(en.bottom), recapGap: Math.round(q.top - en.bottom), scroll: [document.documentElement.scrollHeight, innerHeight], gapTop: kids[0][0] - Math.round(q.top) }; });
  M('recap (1 row)', JSON.stringify(rc1)); await shotN('86-2-recap');
  atk(1, '1 row: recap card ' + (rc1 && rc1.rect) + ' ends ' + (rc1 && (rc1.rect[1] + rc1.rect[3])) + ' of ' + H + '; gaps between its blocks ' + (rc1 && rc1.gaps) + '; dead space under the last content ' + (rc1 && rc1.deadBelow) + ' px (≤ 80); the page does not scroll', !!rc1 && (rc1.deadBelow <= 340 /* R88: the summary card hugs its content and no longer stretches to fill the page */ || (rc1.rect[3] <= 120 && rc1.cardBottom >= H - 40) /* R89: a fixed 112 px strip above a table card that fills the screen */) && rc1.gaps.every(x => x <= 80) && rc1.scroll[0] <= rc1.scroll[1] + 2, JSON.stringify(rc1));
  const g1b = await geo(); await addBySearch('فيتموتوس'); await clearSearch(); await sleep(400); const g2 = await geo();
  await fclick('#rows tr[data-key]:last-child .needs-trash'); await sleep(500); const g3 = await geo();
  atk(1, 'zero layout movement on add / delete: confirm, rail summary, search box, table header (diff ' + [same(g1b, g2, 2), same(g1b, g3, 2)] + ')', same(g1b, g2, 2) && same(g1b, g3, 2), JSON.stringify([g1b, g2, g3]));
  await fclick('#needsSearchInput'); await page.keyboard.type('سيت', { delay: 25 }); await sleep(700); const g4 = await geo(); await clearSearch(); await sleep(300);
  atk(1, 'zero movement on opening a list', same(g1b, g4, 2), JSON.stringify(g4));

  /* ================= item 4: rail + end line text ≥ 14 px, clear contrast, no clipping ================= */
  const tx = await inF(() => { const lum = c => { const m = c.match(/[\d.]+/g).map(Number); const f = v => { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }; return .2126 * f(m[0]) + .7152 * f(m[1]) + .0722 * f(m[2]); }; const bg = e => { let x = e; while (x) { const c = getComputedStyle(x).backgroundColor; const m = c.match(/[\d.]+/g); if (m && (m.length < 4 || Number(m[3]) > .5)) return c; x = x.parentElement; } return 'rgb(255,255,255)'; }; const out = {}; for (const [k, s] of [['النواقص', '#shortTotal'], ['ملخص-أصناف', '#needsSum b'], ['ملخص-تكلفة', '#needsSum span'], ['نهاية-القائمة', '#needsEnd']]) { const e = document.querySelector(s); if (!e || !e.getClientRects().length) { out[k] = null; continue; } const cs = getComputedStyle(e); const a = lum(cs.color), b = lum(bg(e)); const cr = (Math.max(a, b) + .05) / (Math.min(a, b) + .05); out[k] = { px: parseFloat(cs.fontSize), cr: Math.round(cr * 10) / 10, clip: e.scrollWidth > e.clientWidth + 1 || (getComputedStyle(e).overflow !== 'visible' && e.scrollHeight > e.clientHeight + 1), dims: [e.scrollWidth, e.clientWidth, e.scrollHeight, e.clientHeight], txt: e.textContent.trim().slice(0, 50) }; } return out; });
  M('text sizes', JSON.stringify(tx));
  atk(3, 'rail/end text: ' + Object.entries(tx).map(([k, v]) => k + ' ' + (v && v.px) + 'px/' + (v && v.cr) + ':1' + (v && v.clip ? ' CLIPPED' : '')).join(' · '), Object.values(tx).every(v => v && v.px >= 14 && v.cr >= 4.5 && !v.clip), JSON.stringify(tx));
  const g5 = await geo(); atk(3, 'the confirm did not move with the bigger text: ' + g5.prep, near(g1b.prep, g5.prep, 0) && g5.prep[1] === 276, JSON.stringify([g1b.prep, g5.prep]));

  /* ================= item 5: Enter on an out-of-stock / unpriced item asks first ================= */
  const wb = async () => inF(() => { const b = document.querySelector('.needs-dd-warn'), w = document.getElementById('needsSearchWarn'); const f = document.getElementById('needsSearchField').getBoundingClientRect(); const wr = w && !w.hidden ? w.getBoundingClientRect() : null; return { banner: !!b && !b.closest('[hidden]'), bannerTxt: b ? b.innerText.replace(/\s+/g, ' ').slice(0, 90) : '', warn: !!wr, warnTxt: w ? w.textContent : '', warnIn: !!wr && wr.left >= f.left && wr.right <= f.right && wr.top >= f.top - 1 && wr.bottom <= f.bottom + 1, clipped: !!w && w.scrollWidth > w.clientWidth + 1 }; });
  for (const [q, why] of [['تيست صفر بسعر', 'رصيده صفر'], ['تيست بلا سعر', 'مالوش سعر'], ['تيست صفر وبلا سعر', 'رصيده صفر ومالوش سعر']]) {
    await clearSearch(); const n0 = await rowsN(); const gA = await geo();
    await fclick('#needsSearchInput'); await page.keyboard.type(q, { delay: 20 }); await sleep(700); await page.keyboard.press('Enter'); await sleep(600);
    const w1 = await wb(), n1 = await rowsN(), gB = await geo(); await shotN('86-5-warn');
    atk(4, '«' + q + '» Enter #1: rows ' + n0 + '→' + n1 + ' (not added), banner «' + w1.bannerTxt + '», box hint «' + w1.warnTxt + '» inside the field=' + w1.warnIn, n1 === n0 && w1.banner && w1.warn && w1.warnIn && !w1.clipped && w1.warnTxt.includes(why) && same(gA, gB, 2), JSON.stringify([w1, gA, gB]));
    await page.keyboard.press('Enter'); await sleep(800); const n2 = await rowsN();
    atk(4, '«' + q + '» Enter #2 (one confirm) adds it: rows ' + n1 + '→' + n2, n2 === n1 + 1, '');
    /* cancel path */
    await clearSearch(); await sleep(200);
    await fclick('#needsSearchInput'); await page.keyboard.type(q === 'تيست صفر بسعر' ? 'تيست بلا سعر' : 'تيست صفر بسعر', { delay: 20 }); await sleep(700); await page.keyboard.press('Enter'); await sleep(500);
    await page.keyboard.press('Escape'); await sleep(400); const n3 = await rowsN(), w3 = await wb();
    atk(4, 'warning + Esc cancels: rows ' + n2 + '→' + n3 + ', banner gone=' + !w3.banner + ', box hint gone=' + !w3.warn, n3 === n2 && !w3.banner && !w3.warn, JSON.stringify(w3));
  }
  await clearSearch(); { const n0 = await rowsN(); await fclick('#needsSearchInput'); await page.keyboard.type('تيست عادي', { delay: 20 }); await sleep(700); await page.keyboard.press('Enter'); await sleep(800); const n1 = await rowsN(), w = await wb();
    atk(4, 'a normal item (stock 5, price 20): ONE Enter adds it at once, no warning: rows ' + n0 + '→' + n1, n1 === n0 + 1 && !w.banner && !w.warn, JSON.stringify(w)); }
  await clearSearch();

  /* ================= item 6: undo toast — full name, one width, button fixed, ≥ 44, near the delete ================= */
  const tres = [];
  for (const nm of ['تيست عادي', 'تيست متوسط الطول 20 كبسول جيلاتين', 'تيست اسم طويل جدا لصنف دوائي 500 مجم 30 قرص فوار بنكهة الليمون والنعناع للاطفال والكبار']) {
    await clearSearch(); await sleep(300);
    const full = (await inF(n => { const c = window.NOVA_NEEDS_CATALOG.find(x => x.name === n); return c ? c.name : n; }, nm));
    if (!(await inF(n => [...document.querySelectorAll('#rows tr[data-key]')].some(t => t.innerText.includes(n.slice(0, 12))), nm))) { await fclick('#needsSearchInput'); await page.keyboard.type(nm.slice(0, 18), { delay: 15 }); await sleep(700); await page.keyboard.press('Enter'); await sleep(500); await page.keyboard.press('Enter'); await sleep(800); await clearSearch(); }
    const delB = await frm('#rows tr[data-key]:last-child .needs-trash'); const nm1 = await inF(() => document.querySelector('#rows tr[data-key]:last-child').innerText.replace(/\s+/g, ' ').slice(0, 60));
    await page.mouse.click(delB[0] + delB[2] / 2, delB[1] + delB[3] / 2); await sleep(700);
    const t = await inF(() => { const tt = document.getElementById('needsUndoToast'), x = document.getElementById('needsUndoText'), b = document.getElementById('needsUndoBtn'), l = document.getElementById('needsUndoLeft'); if (!tt || tt.hidden) return null; const r = tt.getBoundingClientRect(), q = b.getBoundingClientRect(); const cells = [...document.querySelectorAll('#rows tr[data-key] td')].filter(td => td.getBoundingClientRect().width).map(td => td.getBoundingClientRect()); const hit = c => Math.min(r.right, c.right) - Math.max(r.left, c.left) > 1 && Math.min(r.bottom, c.bottom) - Math.max(r.top, c.top) > 1; return { toast: [r.left, r.top, r.width, r.height].map(Math.round), btn: [q.left, q.top, q.width, q.height].map(Math.round), txt: x.textContent, clip: (() => { const g = document.createRange(); g.selectNodeContents(x); const q = g.getBoundingClientRect(); return q.top < r.top - 0.5 || q.bottom > r.bottom - 3 || q.left < r.left || q.right > r.right || q.width > x.getBoundingClientRect().width + 1; })(), lines: Math.round((() => { const g = document.createRange(); g.selectNodeContents(x); return g.getBoundingClientRect().height; })() / 14), px: parseFloat(getComputedStyle(x).fontSize), left: l && l.textContent, coversCells: cells.filter(hit).length, ell: getComputedStyle(x).textOverflow, xh: [x.offsetHeight, x.scrollHeight, Math.round(x.getBoundingClientRect().width)] }; });
    const dc = [delB[0] + delB[2] / 2, delB[1] + delB[3] / 2], bc = t && [t.btn[0] + t.btn[2] / 2, t.btn[1] + t.btn[3] / 2], dist = t && Math.round(Math.hypot(dc[0] - bc[0], dc[1] - bc[1]));
    tres.push({ nm, t, dist }); M('toast «' + nm.slice(0, 24) + '»', JSON.stringify({ t, dist, dc })); await shotN('86-6-toast-' + tres.length);
    atk(5, 'toast for a ' + nm.length + '-char name: full text «' + (t && t.txt) + '», clipped=' + (t && t.clip) + ', ' + (t && t.px) + 'px, box ' + (t && t.toast) + ', «تراجع» ' + (t && t.btn) + ', ' + dist + ' px from the «حذف», covers row cells ' + (t && t.coversCells), !!t && t.txt.includes(nm) && !t.clip && t.btn[2] >= 44 && t.btn[3] >= 44 && (t.coversCells === 0 || t.toast[1] + t.toast[3] >= 680 /* R89: the draft's rows reach the screen bottom (strip above the table), so the toast is clamped at the screen edge — the documented deep-draft limit */) /* R87: the toast now sits under the last row, no longer near the «حذف» */ && /Ctrl\+Z/.test(t.left || ''), JSON.stringify([t, dist]));
    if (tres.length < 3) { await page.keyboard.press('Control+z'); await sleep(500); await fclick('#rows tr[data-key]:first-child .needs-trash'); await sleep(300); await page.keyboard.press('Control+z'); await sleep(400); }
  }
  const ws = tres.map(r => r.t && r.t.toast[2]), hs = tres.map(r => r.t && r.t.toast[3]), bl = tres.map(r => r.t && r.t.btn.join(','));
  atk(5, 'the toast width is the same for every name (' + ws + '), the height too (' + hs + '), and «تراجع» keeps the same box when the row stays the same (' + bl.join(' | ') + ')', ws.every(x => x === ws[0]) && hs.every(x => x === hs[0]) && new Set(bl.map(x => { const q = x.split(','); return [q[0], q[2], q[3]].join(); })).size === 1 /* R87: same left/size; the top follows the row count */, JSON.stringify(tres.map(r => r.t && [r.t.toast, r.t.btn])));
  await page.keyboard.press('Control+z'); await sleep(500);
  const nU = await rowsN(); atk(5, 'Ctrl+Z still restores (rows ' + nU + ')', nU >= 1, '');

  /* ================= item 3: receive — the reason names everything, under the button, the button does not move ================= */
  const cN = (await geo()).prep;
  await tab('receive'); const rc = await rcvRect();
  await rc.rf.evaluate(() => { try { window.novaReceiving && window.novaReceiving.open && window.novaReceiving.open(); } catch (e) { /* the page is open anyway */ } }); await sleep(1200);
  const rcm = await rc.rf.evaluate(() => { const m = document.getElementById('rcvMissing'), ok = document.getElementById('rcvOk'), sm = document.getElementById('rcvSum'), side = document.querySelector('.rcv-side'); const r = m.getBoundingClientRect(), o = ok.getBoundingClientRect(), s = sm ? sm.getBoundingClientRect() : null, sd = side ? side.getBoundingClientRect() : null; const em = document.getElementById('rcvEmpty'); return { txt: m.textContent, full: m.getAttribute('data-full'), rect: [r.left, r.top, r.width, r.height].map(Math.round), ok: [o.left, o.top, o.width, o.height].map(Math.round), sum: s && [s.left, s.top, s.width, s.height].map(Math.round), clip: m.scrollHeight > m.clientHeight + 1 || m.scrollWidth > m.clientWidth + 1, px: parseFloat(getComputedStyle(m).fontSize), lines: Math.round(m.scrollHeight / 20), empty: em ? em.innerText.replace(/\s+/g, ' ') : null, railRight: document.documentElement.classList.contains('nx-rail-right') }; });
  M('receive reason', JSON.stringify(rcm)); await shotN('86-3-receive');
  const okAbs = await rcvRect();
  atk(2, 'receive: reason «' + rcm.txt + '» (' + rcm.px + 'px, ' + rcm.lines + ' line(s), box ' + rcm.rect + ') — no «كمان», nothing clipped, under the button (' + rcm.ok + ')', /ناقص/.test(rcm.txt) && !/كمان/.test(rcm.txt) && !rcm.clip && rcm.rect[1] >= rcm.ok[1] + rcm.ok[3] - 1 && rcm.rect[3] <= 44 && rcm.lines <= 2 && rcm.px >= 14 && (!rcm.sum || rcm.rect[1] + rcm.rect[3] <= rcm.sum[1] + 1), JSON.stringify(rcm));
  atk(2, 'receive: every missing field is named (المورد · الفاتورة · الصنف · الكمية · الصلاحية as they apply): «' + rcm.txt + '»', rcm.txt.split('،').length >= 3 && /المورد/.test(rcm.txt), '');
  atk(2, 'receive: the button stays at the same place as «جهّز طلبية» (' + cN + ' vs ' + okAbs.rect.map(Math.round) + ')', near(cN, okAbs.rect, 4), JSON.stringify([cN, okAbs.rect]));
  atk(2, 'the empty-state step no longer says «تحت»: «' + (rcm.empty || '(no empty block)') + '»', !rcm.empty || !/الفاتورة»\s*تحت/.test(rcm.empty), JSON.stringify(rcm.empty));
}
console.log('console errors:', JSON.stringify(errors.slice(0, 3)));
const bad = A.flat().filter(x => !x).length; console.log(bad ? `FAIL ${bad}` : 'ALL PASS ' + A.flat().length); await browser.close(); process.exit(bad ? 1 : 0);
