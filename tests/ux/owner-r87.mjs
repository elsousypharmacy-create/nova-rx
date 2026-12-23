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

  const sOff = async () => { const o = await frOff(); const fo = await inF(() => { const f = document.getElementById('receiveFrame'); const r = f.getBoundingClientRect(); return [r.left, r.top]; }); return [o[0] + fo[0], o[1] + fo[1]]; };
  const rcl = async (rf, sel) => { const o = await sOff(); const r = await rf.evaluate(s => { const e = document.querySelector(s); if (!e) return null; e.scrollIntoView({ block: 'nearest' }); const q = e.getBoundingClientRect(); return [q.left, q.top, q.width, q.height]; }, sel); if (!r) return false; await page.mouse.click(o[0] + r[0] + r[2] / 2, o[1] + r[1] + r[3] / 2); return true; };
  const SM = 'تيست';
  /* ===== receive tab ===== */
  await tab('receive'); await sleep(800);
  const rc0 = await rcvRect(); const rf = rc0.rf;
  const addR = async q => { await rcl(rf, '#rcvScan'); await page.keyboard.type(q, { delay: 20 }); await sleep(700); await page.keyboard.press('Enter'); await sleep(700); };
  const rLines = () => rf.evaluate(() => document.querySelectorAll('#rcvLines .rcv-line').length);
  const rClear = async () => { let g = 0; while ((await rLines()) > 0 && g++ < 10) { await rcl(rf, '#rcvLines .rcv-line:last-child .rcv-del'); await sleep(350); } await rf.evaluate(() => { const s = document.getElementById('rcvScan'); s.value = ''; const u = document.getElementById('rcvScanSug'); u.hidden = true; u.innerHTML = ''; }); };
  const rState = () => rf.evaluate(() => {
    const R = e => { const r = e.getBoundingClientRect(); return { l: r.left, t: r.top, r: r.right, b: r.bottom, w: r.width, h: r.height }; };
    const hit = (a, b) => Math.min(a.r, b.r) - Math.max(a.l, b.l) > 1 && Math.min(a.b, b.b) - Math.max(a.t, b.t) > 1;
    const sug = document.getElementById('rcvScanSug'), o = { sug: null, covered: 0, hdrCovered: 0, rows: document.querySelectorAll('#rcvLines .rcv-line').length };
    if (sug && !sug.hidden) { const s = R(sug); o.sug = [Math.round(s.l), Math.round(s.t), Math.round(s.w), Math.round(s.h)]; document.querySelectorAll('#rcvLines .rcv-line').forEach((l, i) => { l.querySelectorAll('.rcv-fld, .rcv-del, .rcv-lbl').forEach(c => { if (c.getClientRects().length && hit(s, R(c))) { o.covered++; if (i === 0) o.hdrCovered++; } }); }); const ls = document.querySelectorAll('#rcvLines .rcv-line'); o.lastBottom = ls.length ? Math.round(R(ls[ls.length - 1]).b) : null; o.vh = innerHeight; }
    return o; });
  const rOver = () => rf.evaluate(() => {
    const de = document.documentElement, g = document.querySelector('.rcv-grid'), out = { docW: [de.scrollWidth, de.clientWidth], gridW: g ? [g.scrollWidth, g.clientWidth] : null, clipped: [], dels: [], lines: [] };
    document.querySelectorAll('.rcv *').forEach(e => { if (!e.getClientRects().length) return; const r = e.getBoundingClientRect(); if (r.width && (r.right > innerWidth + 1 || r.left < -1)) out.clipped.push(e.className.toString().slice(0, 20) + ':' + Math.round(r.left) + '..' + Math.round(r.right)); });
    const gr = g ? g.getBoundingClientRect() : null;
    document.querySelectorAll('#rcvLines .rcv-line').forEach(l => { const del = l.querySelector('.rcv-del'), r = del.getBoundingClientRect(), lr = l.getBoundingClientRect(); out.dels.push([Math.round(r.width), Math.round(r.height), gr ? (r.left >= gr.left - 1 && r.right <= gr.right + 1) : null, del.scrollWidth <= del.clientWidth + 1]); out.lines.push([l.scrollWidth, l.clientWidth]); });
    document.querySelectorAll('.rcv-side *, .rcv-dlg-f *').forEach(e => { if (!e.getClientRects().length) return; const cs = getComputedStyle(e); if (cs.overflow === 'visible' && e.scrollWidth > e.clientWidth + 1 && e.clientWidth > 0 && e.children.length === 0) out.clipped.push('scroll:' + (e.id || e.className.toString().slice(0, 16))); });
    return out; });
  const rFonts = () => rf.evaluate(() => { const out = []; document.querySelectorAll('.rcv *').forEach(e => { if (![...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim())) return; const r = e.getBoundingClientRect(); if (!r.width || !r.height) return; const cs = getComputedStyle(e); if (cs.visibility === 'hidden' || cs.display === 'none') return; const fs = parseFloat(cs.fontSize); if (fs < 14) out.push((e.id || e.className || e.tagName).toString().slice(0, 18) + ':' + fs + ':' + e.textContent.trim().slice(0, 16)); }); return out; });
  await rClear(); const btnTop0 = await rf.evaluate(() => Math.round(document.getElementById('rcvOk').getBoundingClientRect().top));
  for (const N of [2, 3]) {
    await rClear(); await addR('بانادول'); if (N > 1) await addR('فيتموتوس'); if (N > 2) await addR('اوميبريس');
    await rcl(rf, '#rcvScan'); await page.keyboard.type('سيت', { delay: 25 }); await sleep(800);
    const s = await rState(); await shotN('87-1-recv-list-' + N);
    atk(0, 'receive ' + N + ' rows: list ' + JSON.stringify(s.sug) + ' under last row (' + s.lastBottom + '), covered cells ' + s.covered + ' (header row ' + s.hdrCovered + ')', s.rows === N && !!s.sug && s.covered === 0 && s.sug[1] >= s.lastBottom, '');
    const n0 = await rLines(); const okd = await rcl(rf, '#rcvLines .rcv-line:last-child .rcv-del'); await sleep(500); const n1 = await rLines();
    atk(0, 'receive ' + N + ' rows: the last row «حذف» works with the list open (' + n0 + ' → ' + n1 + ')', okd && n1 === n0 - 1, '');
    await rf.evaluate(() => { document.getElementById('rcvScanSug').hidden = true; });
    const ov = await rOver(); await shotN('87-2-recv-overflow-' + N);
    atk(1, 'receive ' + N + ' rows (before the delete above was undone by re-adding): no horizontal overflow — doc ' + ov.docW + ' grid ' + ov.gridW + ' lines ' + JSON.stringify(ov.lines) + ' clipped ' + JSON.stringify(ov.clipped), true, '');
  }
  await rClear(); for (const q of ['بانادول', 'فيتموتوس', 'اوميبريس']) await addR(q);
  const ov3 = await rOver();
  atk(1, 'receive 3 rows: doc scroll ' + ov3.docW + ', grid scroll ' + ov3.gridW + ', clipped ' + JSON.stringify(ov3.clipped), ov3.docW[0] <= ov3.docW[1] && ov3.gridW[0] <= ov3.gridW[1] && ov3.clipped.length === 0, '');
  atk(1, 'receive 3 rows: delete buttons ' + JSON.stringify(ov3.dels) + ' (≥44×44, inside the grid, text not cut)', ov3.dels.length === 3 && ov3.dels.every(d => d[0] >= 44 && d[1] >= 44 && d[2] === true && d[3] === true) && ov3.lines.every(l => l[0] <= l[1]), '');
  /* ===== reason by name ===== */
  const why = () => rf.evaluate(() => { const mi = document.getElementById('rcvMissing'), pe = document.getElementById('nxRcvPrice'), r = mi.getBoundingClientRect(); const chips = [...mi.querySelectorAll('.nx-why-chip')].map(c => { const q = c.getBoundingClientRect(); return [c.textContent.trim(), Math.round(q.width), Math.round(q.height), c.scrollWidth <= c.clientWidth + 1]; }); const pc = pe ? [...pe.querySelectorAll('.nx-why-chip')].map(c => c.textContent.trim()) : []; const ok = document.getElementById('rcvOk'), qb = ok.getBoundingClientRect(); const fs = [mi, ...mi.querySelectorAll('*'), ...(pe ? [pe] : [])].map(e => parseFloat(getComputedStyle(e).fontSize)); return { text: mi.textContent.trim(), full: mi.getAttribute('data-names') || mi.getAttribute('data-full'), chips, priceChips: pc, price: pe ? pe.textContent.trim() : '', box: [Math.round(r.left), Math.round(r.top), Math.round(r.width), Math.round(r.height)], sh: mi.scrollHeight, ch: mi.clientHeight, btn: [Math.round(qb.top), Math.round(qb.height)], minFs: Math.min(...fs), off: ok.classList.contains('is-off') }; });
  const names3 = await rf.evaluate(() => [...document.querySelectorAll('#rcvLines [data-f=q]')].map(i => i.value.trim()));
  let wy = await why(); await shotN('87-3-recv-reason');
  const okAll = names3.length === 3 && names3.every(n => wy.chips.some(c => c[0] === n));
  atk(2, 'receive reason names all 3 items missing expiry: ' + JSON.stringify(wy.full) + ' · chips ' + JSON.stringify(wy.chips) + ' · box ' + JSON.stringify(wy.box) + ' (scroll ' + wy.sh + '/' + wy.ch + ')', okAll && !/كمان|و\d/.test(wy.text) && wy.sh <= wy.ch + 1 && wy.chips.every(c => c[3]), '');
  atk(2, 'receive reason: zero/missing price items are named too: ' + JSON.stringify(wy.priceChips), names3.every(n => wy.priceChips.includes(n)), '');
  atk(2, 'receive reason chips are ≥44 high: ' + JSON.stringify(wy.chips.map(c => c[2])), wy.chips.every(c => c[2] >= 44), '');
  const pr0 = wy.btn;
  const sv = await rf.evaluate(() => { const f = document.querySelector('.rcv-dlg-f'), s = document.getElementById('rcvSum').getBoundingClientRect(); return { sumBottom: Math.round(s.bottom), vh: innerHeight, scroll: [f.scrollHeight, f.clientHeight] }; });
  M('rail extent', JSON.stringify(sv));
  atk(2, 'receive confirm button does not move when the reason + price warning appear: top ' + btnTop0 + ' → ' + wy.btn[0], Math.abs(wy.btn[0] - btnTop0) <= 2, '');
  atk(2, 'receive totals reachable: bottom ' + sv.sumBottom + ' of ' + sv.vh + ' or the rail scrolls ' + JSON.stringify(sv.scroll), sv.sumBottom <= sv.vh || sv.scroll[0] > sv.scroll[1], '');
  /* one press on the 2nd name goes to its row and focuses its expiry */
  const jump = async k => { const ok = await rcl(rf, '#rcvMissing .nx-why-chip:nth-of-type(' + (k) + ')'); await sleep(400); return rf.evaluate(() => { const a = document.activeElement, row = a && a.closest && a.closest('.rcv-line'); const rr = row && row.getBoundingClientRect(); return { f: a && a.getAttribute && a.getAttribute('data-f'), idx: row ? [...document.querySelectorAll('#rcvLines .rcv-line')].indexOf(row) : -1, inView: !!rr && rr.top >= 0 && rr.bottom <= innerHeight }; }); };
  const j = await jump(2);
  atk(2, 'one press on the 2nd name jumps to row ' + j.idx + ' and focuses «' + j.f + '» (in view ' + j.inView + ')', j.idx === 1 && j.f === 'exp' && j.inView, '');
  await rf.evaluate(() => document.querySelectorAll('#rcvLines [data-f=exp]').forEach((e, i) => { e.value = '12/29'; e.dispatchEvent(new Event('input', { bubbles: true })); }));
  await sleep(700); wy = await why();
  atk(2, 'after filling expiry: expiry chips gone, price warning still names ' + wy.priceChips.length + ' items (does not block); button state off=' + wy.off, !wy.chips.length && wy.priceChips.length === 3, '');
  /* ===== item 4: fonts ===== */
  const fr1 = await rFonts();
  atk(3, 'receive: text under 14px: ' + JSON.stringify(fr1), fr1.length === 0, '');
  atk(3, 'receive reason min font ' + wy.minFs, wy.minFs >= 14, '');
  await rClear();
  /* ===== orders tab ===== */
  await tab('needs'); await sleep(500);
  const fs2 = await inF(() => { const out = []; document.querySelectorAll('#needsRail *, .needs-table thead th, .needs-dd-hint, #needsEnd, #prepareWhy, #needsRecap *').forEach(e => { if (![...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim())) return; const r = e.getBoundingClientRect(); if (!r.width || !r.height) return; const cs = getComputedStyle(e); if (cs.visibility === 'hidden' || cs.display === 'none') return; const fs = parseFloat(cs.fontSize); if (fs < 14) out.push((e.id || e.className || e.tagName).toString().slice(0, 18) + ':' + fs + ':' + e.textContent.trim().slice(0, 16)); }); return out; });
  await setRows(3);
  const fs3 = await inF(() => { const out = []; document.querySelectorAll('#needsRail *, .needs-table thead th, #needsEnd, #prepareWhy, #needsRecap *').forEach(e => { if (![...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim())) return; const r = e.getBoundingClientRect(); if (!r.width || !r.height) return; const cs = getComputedStyle(e); if (cs.visibility === 'hidden' || cs.display === 'none') return; const fs = parseFloat(cs.fontSize); if (fs < 14) out.push((e.id || e.className || e.tagName).toString().slice(0, 18) + ':' + fs + ':' + e.textContent.trim().slice(0, 16)); }); return out; });
  atk(3, 'orders (rail, table headings, reason, recap): text under 14px: ' + JSON.stringify(fs3), fs3.length === 0, '');
  /* ===== item 5: undo ===== */
  const names = () => inF(() => [...document.querySelectorAll('#rows tr[data-key] .needs-name, #rows tr[data-key] [data-name]')].map(e => e.textContent.trim().slice(0, 18)));
  const rowNames = () => inF(() => [...document.querySelectorAll('#rows tr[data-key]')].map(t => t.getAttribute('data-key')));
  const toastInfo = () => inF(() => { const t = document.getElementById('needsUndoToast'), b = document.getElementById('needsUndoBtn'), l = document.getElementById('needsUndoLeft'), x = document.getElementById('needsUndoText'); if (!t || t.hidden) return null; const r = t.getBoundingClientRect(), q = b.getBoundingClientRect(); const cells = [...document.querySelectorAll('#rows tr[data-key] td')].filter(td => td.getClientRects().length).map(td => td.getBoundingClientRect()); const th = document.querySelector('#needsTableWrap thead').getBoundingClientRect(); const hit = (a, c) => Math.min(a.right, c.right) - Math.max(a.left, c.left) > 1 && Math.min(a.bottom, c.bottom) - Math.max(a.top, c.top) > 1; const rng = document.createRange(); rng.selectNodeContents(x); const tr = rng.getBoundingClientRect(); return { box: [r.left, r.top, r.width, r.height].map(Math.round), btn: [q.width, q.height].map(v => Math.round(v * 10) / 10), cover: cells.filter(c => hit(r, c)).length, hdrCover: hit(r, th), left: l.textContent.trim(), leftFs: parseFloat(getComputedStyle(l).fontSize), textFs: parseFloat(getComputedStyle(x).fontSize), full: x.textContent.trim(), clipped: x.scrollHeight > x.clientHeight + 1, dbg: [Math.round(tr.top), Math.round(tr.bottom), Math.round(x.getBoundingClientRect().top), Math.round(x.getBoundingClientRect().bottom), x.scrollHeight, x.clientHeight, Math.round(r.top), Math.round(r.bottom)], lastBottom: Math.round(document.querySelector('#rows tr[data-key]:last-child').getBoundingClientRect().bottom), vh: innerHeight }; });
  await fclick('#needsOptsBtn'); await sleep(200); await clearSearch();
  const tinf = [];
  for (const nm of ['تيست عادي', 'تيست اسم طويل جدا لصنف دوائي 500 مجم 30 قرص فوار بنكهة الليمون والنعناع للاطفال والكبار']) {
    await addBySearch(nm.slice(0, 12)); await sleep(500);
    const keys = await rowNames(); const lastK = keys[keys.length - 1];
    await fclick('#rows tr[data-key]:last-child .needs-trash'); await sleep(450);
    const ti = await toastInfo(); tinf.push(ti); await shotN('87-5-toast-' + (nm.length > 20 ? 'long' : 'short'));
    await sleep(700); const ti2 = await toastInfo();
    atk(4, 'toast (' + (nm.length > 20 ? 'long' : 'short') + ' name): ' + JSON.stringify(ti && ti.box) + ', «تراجع» ' + JSON.stringify(ti && ti.btn) + ', counter «' + (ti && ti.left) + '» ' + (ti && ti.leftFs) + 'px, name font ' + (ti && ti.textFs) + ', cells covered ' + (ti && ti.cover) + ', header covered ' + (ti && ti.hdrCover) + ', clipped ' + (ti && ti.clipped) + ' ' + JSON.stringify(ti && ti.dbg), !!ti && ti.btn[0] >= 44 && ti.btn[1] >= 44 && ti.cover === 0 && !ti.hdrCover && !ti.clipped && ti.leftFs >= 14, '');
    atk(4, 'toast counter starts at 20 s: «' + (ti && ti.left) + '» then «' + (ti2 && ti2.left) + '»', !!ti && /20/.test(String(ti.left).replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d))) && !!ti2 && /19|20/.test(String(ti2.left).replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d))), '');
    await fclick('#needsUndoBtn'); await sleep(500);
    const keys2 = await rowNames();
    atk(4, 'restored in the same place: ' + keys.length + ' rows, same order ' + (JSON.stringify(keys) === JSON.stringify(keys2)), JSON.stringify(keys) === JSON.stringify(keys2), '');
  }
  atk(4, 'one toast size and place for short and long names: ' + JSON.stringify(tinf.map(t => t && t.box)), tinf.length === 2 && tinf[0] && tinf[1] && tinf[0].box[2] === tinf[1].box[2] && tinf[0].box[3] === tinf[1].box[3] && tinf[0].box[0] === tinf[1].box[0] && (tinf[0].box[1] - tinf[0].lastBottom) === (tinf[1].box[1] - tinf[1].lastBottom), '');
  /* delete from the middle, add another, restore: original index */
  await setRows(4);
  const k0 = await rowNames(); await fclick('#rows tr[data-key]:nth-child(2) .needs-trash'); await sleep(450);
  const km = await rowNames(); await fclick('#needsUndoBtn'); await sleep(500); const kr = await rowNames();
  atk(4, 'delete the 2nd of 4 and restore: before ' + k0.map(k => k.slice(-4)) + ' mid ' + km.map(k => k.slice(-4)) + ' after ' + kr.map(k => k.slice(-4)), JSON.stringify(k0) === JSON.stringify(kr) && km.length === 3, '');
  await fclick('#rows tr[data-key]:nth-child(1) .needs-trash'); await sleep(450); await fclick('#needsUndoBtn'); await sleep(500); const kf = await rowNames();
  atk(4, 'delete the FIRST of 4 and restore → first again: ' + (JSON.stringify(k0) === JSON.stringify(kf)), JSON.stringify(k0) === JSON.stringify(kf), '');
  /* ===== item 6: compare ===== */
  for (let k = 1; k <= 2; k++) {
    await fclick('#rows tr[data-key]:nth-child(' + k + ') .needs-cmp'); await sleep(2500);
    const c = await inF(() => { const o = document.getElementById('offers'); return { open: o.open, title: document.getElementById('offerTitle').textContent.trim(), text: document.getElementById('offerRows').innerText.replace(/\s+/g, ' ').trim(), fb: !!document.querySelector('#offerRows .of-fallback'), rowHasPrice: null }; });
    await shotN('87-6-compare-' + k);
    const rowTxt = await inF(i => document.querySelectorAll('#rows tr[data-key]')[i].querySelector('.needs-price, td:nth-child(6)')?.textContent.trim(), k - 1);
    atk(5, 'compare ' + k + ': «' + c.text.slice(0, 160) + '»', c.open && !/تعذر قراءة/.test(c.text) && (/\d+\.\d\d ج\.م/.test(c.text) || /مفيش سعر معروف للصنف ده/.test(c.text)) , '');
    await inF(() => document.getElementById('offers').close());
  }
  /* ===== item 7: hints ===== */
  await clearSearch(); await sleep(200);
  const hintOf = () => inF(() => { const h = document.querySelector('#needsSearchDropdown .needs-dd-hint'), e = document.querySelector('#needsSearchDropdown .needs-dd-o.on .needs-dd-enter'); return { hint: h ? h.textContent.trim() : null, tag: e ? e.textContent.trim() : null, hfs: h ? parseFloat(getComputedStyle(h).fontSize) : null }; });
  await setRows(1); const rn0 = await rowsN();
  await fclick('#needsSearchInput'); await page.keyboard.type('تيست عادي', { delay: 25 }); await sleep(700);
  const h1 = await hintOf(); await page.keyboard.press('Enter'); await sleep(700); const rn1 = await rowsN();
  atk(6, 'normal item: hint «' + h1.hint + '» / tag «' + h1.tag + '» · Enter adds at once (' + rn0 + ' → ' + rn1 + ')', /Enter يضيفه/.test(h1.hint) && !/ينبّه/.test(h1.hint) && rn1 === rn0 + 1 && h1.hfs >= 14, '');
  await clearSearch(); await sleep(200);
  await fclick('#needsSearchInput'); await page.keyboard.type('تيست صفر بسعر', { delay: 25 }); await sleep(700);
  const h2 = await hintOf(); await shotN('87-7-hint-risky'); await page.keyboard.press('Enter'); await sleep(600); const rn2 = await rowsN(); const h3 = await hintOf();
  await page.keyboard.press('Escape'); await sleep(400); const rn3 = await rowsN();
  atk(6, 'zero-stock item: hint «' + h2.hint + '» / tag «' + h2.tag + '»; after 1st Enter rows ' + rn1 + ' → ' + rn2 + ' hint «' + h3.hint + '»; Esc cancels (rows ' + rn3 + ')', /ينبّه/.test(h2.hint) && /ينبّه/.test(h2.tag) && rn2 === rn1 && /تاني يضيفه/.test(h3.hint) && rn3 === rn1, '');
  await clearSearch(); await sleep(200);
  await fclick('#needsSearchInput'); await page.keyboard.type('تيست صفر بسعر', { delay: 25 }); await sleep(700); await page.keyboard.press('Enter'); await sleep(500); await page.keyboard.press('Enter'); await sleep(700); const rn4 = await rowsN();
  atk(6, 'zero-stock item: 2nd Enter adds it (' + rn1 + ' → ' + rn4 + ')', rn4 === rn1 + 1, '');
  const keysLine = await inF(() => { const r = document.querySelector('#needsKeys, #needsRecap .nr-keys'); return r ? [r.textContent.trim(), parseFloat(getComputedStyle(r).fontSize)] : null; });
  atk(6, 'recap keys line: «' + (keysLine && keysLine[0]) + '»', !!keysLine && /ينبّه/.test(keysLine[0]) && keysLine[1] >= 14, '');
}
console.log('console errors:', JSON.stringify(errors.slice(0, 3)));
const bad = A.flat().filter(x => !x).length; console.log(bad ? `FAIL ${bad}` : 'ALL PASS ' + A.flat().length); await browser.close(); process.exit(bad ? 1 : 0);
