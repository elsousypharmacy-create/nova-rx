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
    { id: 't-al', code: '900011', name: 'تيست الفا', stock: 5, price: 31 },
    { id: 't-be', code: '900012', name: 'تيست بيتا', stock: 5, price: 32 },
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

  const rcv = async () => { await tab('receive'); await sleep(600); };
  const cNum = v => Number(String(v).replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[^0-9.]/g, ''));
  /* contrast helper source (runs inside a frame) */
  const CONTRAST = `(el) => { const parse = c => { const m = c.match(/[\\d.]+/g).map(Number); return { r: m[0], g: m[1], b: m[2], a: m.length > 3 ? m[3] : 1 }; }; const lum = c => { const f = v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }; return 0.2126 * f(c.r) + 0.7152 * f(c.g) + 0.0722 * f(c.b); }; let bg = { r: 255, g: 255, b: 255 }; const stack = []; let e = el; while (e) { stack.push(parse(getComputedStyle(e).backgroundColor)); e = e.parentElement; } for (let i = stack.length - 1; i >= 0; i--) { const c = stack[i]; if (c.a > 0) bg = { r: c.r * c.a + bg.r * (1 - c.a), g: c.g * c.a + bg.g * (1 - c.a), b: c.b * c.a + bg.b * (1 - c.a) }; } const fg = parse(getComputedStyle(el).color); const f2 = { r: fg.r * fg.a + bg.r * (1 - fg.a), g: fg.g * fg.a + bg.g * (1 - fg.a), b: fg.b * fg.a + bg.b * (1 - fg.a) }; const a = lum(f2), b = lum(bg); return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05); }`;
  const textScan = (root, extra) => `(() => { const out = []; const C = ${CONTRAST}; document.querySelectorAll('${root} *').forEach(e => { if (![...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim())) return; const r = e.getBoundingClientRect(); if (!r.width || !r.height) return; const cs = getComputedStyle(e); if (cs.visibility === 'hidden' || cs.display === 'none' || Number(cs.opacity) === 0) return; const fs = parseFloat(cs.fontSize), ct = C(e); out.push([(e.id || e.className || e.tagName).toString().slice(0, 20), fs, Math.round(ct * 10) / 10, e.textContent.trim().slice(0, 18)]); }); return out; })()`;

  /* ===== item 1: receive undo ===== */
  await rcv(); const rc0 = await rcvRect(); const rf = rc0.rf;
  const sOff = async () => { const o = await frOff(); const fo = await inF(() => { const f = document.getElementById('receiveFrame'); const r = f.getBoundingClientRect(); return [r.left, r.top]; }); return [o[0] + fo[0], o[1] + fo[1]]; };
  const rcl = async (sel) => { const o = await sOff(); const r = await rf.evaluate(s => { const e = document.querySelector(s); if (!e) return null; e.scrollIntoView({ block: 'nearest' }); const q = e.getBoundingClientRect(); return [q.left, q.top, q.width, q.height]; }, sel); if (!r) return false; await page.mouse.click(o[0] + r[0] + r[2] / 2, o[1] + r[1] + r[3] / 2); return true; };
  const addR = async q => { await rcl('#rcvScan'); await page.keyboard.type(q, { delay: 20 }); await sleep(700); await page.keyboard.press('Enter'); await sleep(700); };
  const rLines = () => rf.evaluate(() => document.querySelectorAll('#rcvLines .rcv-line').length);
  const rClear = async () => { let g = 0; while ((await rLines()) > 0 && g++ < 10) { await rcl('#rcvLines .rcv-line:last-child .rcv-del'); await sleep(350); } await rf.evaluate(() => { const s = document.getElementById('rcvScan'); s.value = ''; const u = document.getElementById('rcvScanSug'); u.hidden = true; u.innerHTML = ''; const t = document.getElementById('nxRcvUndoBtn'); }); };
  const snap = () => rf.evaluate(() => [...document.querySelectorAll('#rcvLines .rcv-line')].map(l => ['q', 'qty', 'bonus', 'cost', 'price', 'exp', 'lot'].map(f => (l.querySelector('[data-f=' + f + ']') || {}).value || '').join('|')));
  const setField = async (row, f, v) => { await rcl('#rcvLines .rcv-line:nth-child(' + row + ') [data-f=' + f + ']'); await page.keyboard.press('Control+a'); await page.keyboard.type(v, { delay: 15 }); await page.keyboard.press('Tab'); await sleep(200); };
  const tst = () => rf.evaluate(() => { const t = document.getElementById('nxRcvUndo'); if (!t || t.hidden) return null; const R = e => { const r = e.getBoundingClientRect(); return { l: r.left, t: r.top, r: r.right, b: r.bottom }; }; const hit = (a, b) => Math.min(a.r, b.r) - Math.max(a.l, b.l) > 1 && Math.min(a.b, b.b) - Math.max(a.t, b.t) > 1; const tr = R(t), btn = document.getElementById('nxRcvUndoBtn').getBoundingClientRect(), x = t.querySelector('.nx-ut'); let cov = 0, hdr = 0; document.querySelectorAll('#rcvLines .rcv-line').forEach((l, i) => l.querySelectorAll('.rcv-fld, .rcv-del, .rcv-lbl').forEach(c => { if (c.getClientRects().length && hit(tr, R(c))) { cov++; if (i === 0) hdr++; } })); const ls = document.querySelectorAll('#rcvLines .rcv-line'); return { box: [tr.l, tr.t, tr.r - tr.l, tr.b - tr.t].map(Math.round), btn: [btn.width, btn.height].map(v => Math.round(v * 10) / 10), left: t.querySelector('.nx-ul').textContent.trim(), leftFs: parseFloat(getComputedStyle(t.querySelector('.nx-ul')).fontSize), fs: parseFloat(getComputedStyle(x).fontSize), clipped: x.scrollHeight > x.clientHeight + 1, cov, hdr, lastBottom: ls.length ? Math.round(ls[ls.length - 1].getBoundingClientRect().bottom) : null, txt: x.textContent.trim() }; });
  await rClear(); for (const q of ['بانادول', 'فيتموتوس', 'اوميبريس']) await addR(q);
  await setField(2, 'qty', '7'); await setField(2, 'exp', '1227'); await setField(2, 'cost', '15.5'); await setField(1, 'exp', '0128'); await setField(3, 'lot', 'L77');
  const s0 = await snap();
  M('receive snapshot before', JSON.stringify(s0));
  await rcl('#rcvLines .rcv-line:nth-child(2) .rcv-del'); await sleep(500);
  const s1 = await snap(); const T1 = await tst(); await shotN('88-1-recv-undo-toast');
  atk(0, 'receive: row 2 deleted (' + s0.length + ' → ' + s1.length + '); toast ' + JSON.stringify(T1 && T1.box) + ', «تراجع» ' + JSON.stringify(T1 && T1.btn) + ', counter «' + (T1 && T1.left) + '» ' + (T1 && T1.leftFs) + 'px, name ' + (T1 && T1.fs) + 'px, cells covered ' + (T1 && T1.cov) + ', first (heading) row covered ' + (T1 && T1.hdr) + ', under the last row (' + (T1 && T1.lastBottom) + ')', s1.length === s0.length - 1 && !!T1 && T1.box[2] === 460 && T1.box[3] === 76 && T1.btn[0] >= 44 && T1.btn[1] >= 44 && T1.cov === 0 && T1.hdr === 0 && T1.box[1] >= T1.lastBottom && T1.leftFs >= 14 && T1.fs >= 14 && !T1.clipped && /20/.test(cNum(T1.left) + ''), '');
  await rcl('#nxRcvUndoBtn'); await sleep(600);
  const s2 = await snap();
  atk(0, 'receive: «تراجع» brings row 2 back exactly: «' + s0[1] + '» → «' + (s2[1] || '') + '» in place ' + (JSON.stringify(s0) === JSON.stringify(s2)), JSON.stringify(s0) === JSON.stringify(s2) && /\|7\|\|15\.5\|\|1227\|/.test(s2[1] || ''), JSON.stringify([s0, s2]));
  /* Ctrl+Z, with text in the search box that must stay */
  await rcl('#rcvLines .rcv-line:nth-child(1) .rcv-del'); await sleep(500);
  const sA = await snap();
  await rcl('#rcvScan'); await page.keyboard.type('abc', { delay: 20 }); await sleep(300);
  await page.keyboard.press('Control+z'); await sleep(600);
  const sB = await snap(); const scanVal = await rf.evaluate(() => document.getElementById('rcvScan').value);
  atk(0, 'receive: Ctrl+Z (focus in the search box with «abc») restores the deleted first row (' + sA.length + ' → ' + sB.length + ') in place and the search text stays «' + scanVal + '»', sB.length === s0.length && JSON.stringify(sB) === JSON.stringify(s0) && scanVal === 'abc', JSON.stringify([sA, sB]));
  await rf.evaluate(() => { document.getElementById('rcvScan').value = ''; const u = document.getElementById('rcvScanSug'); u.hidden = true; });
  /* same size and place for a short and a long name */
  await rcl('#rcvLines .rcv-line:nth-child(3) .rcv-del'); await sleep(450); const Ta = await tst();
  await rcl('#nxRcvUndoBtn'); await sleep(400);
  await rf.evaluate(() => { const l = document.querySelectorAll('#rcvLines .rcv-line'); const i = l[l.length - 1].querySelector('[data-f=q]'); });
  await rf.evaluate(() => window.nxRcvUndo && window.nxRcvUndo({ name: 'تيست اسم طويل جدا لصنف دوائي 500 مجم 30 قرص فوار بنكهة الليمون والنعناع للاطفال والكبار', qty: 3 }, 0, () => [], () => {})); await sleep(300); const Tb = await tst();
  atk(0, 'receive toast: short and long name have the same left/width/height (' + JSON.stringify(Ta && Ta.box) + ' / ' + JSON.stringify(Tb && Tb.box) + '), the long name is not clipped (' + (Tb && Tb.clipped) + ', ' + (Tb && Tb.fs) + 'px)', !!Ta && !!Tb && Ta.box[0] === Tb.box[0] && Ta.box[2] === Tb.box[2] && Ta.box[3] === Tb.box[3] && !Tb.clipped, '');
  await rf.evaluate(() => { const b = document.getElementById('nxRcvUndo'); if (b) b.hidden = true; });
  /* list under the toast */
  await rcl('#rcvLines .rcv-line:nth-child(3) .rcv-del'); await sleep(450); await rcl('#rcvScan'); await page.keyboard.type('سيت', { delay: 25 }); await sleep(800);
  const lt = await rf.evaluate(() => { const t = (document.getElementById('nxRcvUndo') || { getBoundingClientRect: () => ({ bottom: 0 }) }).getBoundingClientRect(), s = document.getElementById('rcvScanSug').getBoundingClientRect(); return [Math.round(t.bottom), Math.round(s.top)]; }); await shotN('88-1-recv-list-under-toast');
  atk(0, 'receive: the search list opens under the live toast (toast bottom ' + lt[0] + ' ≤ list top ' + lt[1] + ')', lt[1] >= lt[0], '');
  await rf.evaluate(() => { document.getElementById('rcvScan').value = ''; document.getElementById('rcvScanSug').hidden = true; });
  await rcl('#nxRcvUndoBtn'); await sleep(400);

  const rOver = () => rf.evaluate(() => {
    const de = document.documentElement, g = document.querySelector('.rcv-grid'), out = { docW: [de.scrollWidth, de.clientWidth], gridW: g ? [g.scrollWidth, g.clientWidth] : null, clipped: [], dels: [], lines: [] };
    document.querySelectorAll('.rcv *').forEach(e => { if (!e.getClientRects().length) return; const r = e.getBoundingClientRect(); if (r.width && (r.right > innerWidth + 1 || r.left < -1)) out.clipped.push(e.className.toString().slice(0, 20) + ':' + Math.round(r.left) + '..' + Math.round(r.right)); });
    const gr = g ? g.getBoundingClientRect() : null;
    document.querySelectorAll('#rcvLines .rcv-line').forEach(l => { const del = l.querySelector('.rcv-del'), r = del.getBoundingClientRect(), lr = l.getBoundingClientRect(); out.dels.push([Math.round(r.width), Math.round(r.height), gr ? (r.left >= gr.left - 1 && r.right <= gr.right + 1) : null, del.scrollWidth <= del.clientWidth + 1]); out.lines.push([l.scrollWidth, l.clientWidth]); });
    document.querySelectorAll('.rcv-side *, .rcv-dlg-f *').forEach(e => { if (!e.getClientRects().length) return; const cs = getComputedStyle(e); if (cs.overflow === 'visible' && e.scrollWidth > e.clientWidth + 1 && e.clientWidth > 0 && e.children.length === 0) out.clipped.push('scroll:' + (e.id || e.className.toString().slice(0, 16))); });
    return out; });
  /* ===== item 4: receive column titles ===== */
  const lbl = () => rf.evaluate(() => [...document.querySelectorAll('#rcvLines .rcv-line:first-child .rcv-lbl')].map(l => { const r = document.createRange(); r.selectNodeContents(l); return [l.textContent.trim(), l.scrollWidth, l.clientWidth, Math.round(r.getBoundingClientRect().width), Math.round(l.getBoundingClientRect().width), getComputedStyle(l).textOverflow]; }));
  const lb = await lbl(); const ovr = await rOver(); await shotN('88-4-recv-titles');
  atk(3, 'receive column titles whole, no dots: ' + JSON.stringify(lb.map(x => x[0] + ':' + x[3] + '/' + x[4])) + ' · doc ' + ovr.docW + ' grid ' + ovr.gridW + ' · delete ' + JSON.stringify(ovr.dels), lb.every(x => x[1] <= x[2] + 1 && x[5] !== 'ellipsis') && lb.some(x => /سعر البيع الجديد/.test(x[0])) && ovr.docW[0] <= ovr.docW[1] && ovr.gridW[0] <= ovr.gridW[1] && ovr.dels.every(d => d[0] >= 44 && d[1] >= 44 && d[3]), '');
  /* ===== item 8 (receive): the grid card hugs its rows ===== */
  await rClear(); await addR('بانادول');
  const dsR = await rf.evaluate(() => { const g = document.querySelector('.rcv-grid').getBoundingClientRect(), l = document.querySelector('#rcvLines .rcv-line:last-child').getBoundingClientRect(); return [Math.round(g.bottom - l.bottom), Math.round(g.height), innerHeight]; }); await shotN('88-8-recv-one-row');
  atk(7, 'receive with one row: empty space inside the grid card under the row ' + dsR[0] + ' px (card ' + dsR[1] + ' px of a ' + dsR[2] + ' px screen)', dsR[0] <= 40 || (dsR[1] >= dsR[2] - 160 /* R89: the card stretches to the screen bottom again, with a guide line under the rows */), '');

  /* ===== orders tab ===== */
  await tab('needs'); await sleep(500);
  await inF(() => { window.NOVA_NEEDS_CATALOG = [
    { id: 't-zero', code: '900001', name: 'تيست صفر بسعر', stock: 0, price: 12 },
    { id: 't-nop', code: '900002', name: 'تيست بلا سعر', stock: 5 },
    { id: 't-ok', code: '900003', name: 'تيست عادي', stock: 5, price: 20 },
    { id: 't-unk', code: '900007', name: 'تيست رصيد مجهول', price: 20 },
    { id: 't-both', code: '900004', name: 'تيست صفر وبلا سعر', stock: 0 },
    { id: 't-al', code: '900011', name: 'تيست الفا', stock: 5, price: 31 },
    { id: 't-be', code: '900012', name: 'تيست بيتا', stock: 5, price: 32 },
    { id: 't-mid', code: '900006', name: 'تيست متوسط الطول 20 كبسول جيلاتين', stock: 5, price: 44 }
  ]; });
  /* ===== item 5: adding moves no existing row ===== */
  const tops = () => inF(() => Object.fromEntries([...document.querySelectorAll('#rows tr[data-key]')].map(t => [t.dataset.key, Math.round(t.getBoundingClientRect().top * 10) / 10])));
  for (const N0 of [1, 3]) {
    await setRows(N0); const t0 = await tops();
    const A1 = N0 === 1 ? 'تيست عادي' : 'تيست الفا', A2 = N0 === 1 ? 'تيست متوسط' : 'تيست بيتا';
    await addBySearch(A1); const t1 = await tops(); await addBySearch(A2); const t2 = await tops();
    const k0 = Object.keys(t0), d1 = Math.max(...k0.map(k => Math.abs(t0[k] - t1[k]))), d2 = Math.max(...k0.map(k => Math.abs(t0[k] - t2[k])));
    const names = await inF(() => [...document.querySelectorAll('#rows tr[data-key] .needs-name')].map(e => e.textContent.trim().slice(0, 12)));
    atk(4, 'start ' + N0 + ' row(s): first row top ' + t0[k0[0]] + ' → ' + t1[k0[0]] + ' → ' + t2[k0[0]] + ' (rows ' + k0.length + '→' + Object.keys(t2).length + '); every existing row moved ≤ ' + Math.max(d1, d2) + ' px; new lines are the last ones (' + names.slice(-2).join(' | ') + ')', Object.keys(t2).length === N0 + 2 &&  Math.max(d1, d2) <= 2 && names[names.length - 1].startsWith(A2.slice(0, 12)), '');
    await shotN('88-5-add-' + N0);
  }
  /* ===== item 6: summary stays visible under a list and a toast ===== */
  await setRows(3); await clearSearch(); await sleep(300);
  const sumVis = () => inF(() => {
    const R = e => { const r = e.getBoundingClientRect(); return { l: r.left, t: r.top, r: r.right, b: r.bottom }; };
    const hit = (a, b) => Math.min(a.r, b.r) - Math.max(a.l, b.l) > 1 && Math.min(a.b, b.b) - Math.max(a.t, b.t) > 1;
    const pops = [...document.querySelectorAll('#needsSearchDropdown, #needsOptsPanel, #needsUndoToast')].filter(e => !e.hidden && e.getClientRects().length).map(e => ({ id: e.id, r: R(e) }));
    const en = document.getElementById('needsEnd'), tiles = [...document.querySelectorAll('#needsRecap .nr-tiles > div')], sum = document.getElementById('needsSum');
    const cells = [...document.querySelectorAll('#rows tr[data-key] td, #needsTableWrap thead th')].filter(e => e.getClientRects().length).map(R);
    const o = { pops: pops.map(p => p.id + ':' + [p.r.l, p.r.t, p.r.r - p.r.l, p.r.b - p.r.t].map(Math.round)), endCov: 0, tileCov: 0, cellCov: 0, tilesInView: true, tiles: tiles.length, tileH: tiles.length ? Math.round(R(tiles[0]).b - R(tiles[0]).t) : 0, sumCov: 0, tileTxt: tiles.map(t => t.innerText.replace(/\s+/g, ' ').trim()) };
    pops.forEach(p => { if (en && hit(p.r, R(en))) o.endCov++; tiles.forEach(t => { if (hit(p.r, R(t))) o.tileCov++; if (R(t).b > innerHeight) o.tilesInView = false; }); cells.forEach(c => { if (hit(p.r, c)) o.cellCov++; }); if (sum && hit(p.r, R(sum))) o.sumCov++; });
    o.tops = pops.map(p => Math.round(p.r.t)); return o; });
  const base6 = await sumVis();
  await fclick('#needsSearchInput'); await page.keyboard.type('سيت', { delay: 25 }); await sleep(800); const v1 = await sumVis(); await shotN('88-6-list-summary');
  atk(5, 'search list open: ' + v1.pops.join(' ') + '; covers end-line ' + v1.endCov + ', summary tiles ' + v1.tileCov + ' (tiles ' + JSON.stringify(v1.tileTxt) + ', in view ' + v1.tilesInView + '), cells/headings ' + v1.cellCov + ', rail summary ' + v1.sumCov, v1.endCov === 0 && v1.tileCov === 0 && v1.cellCov === 0 && v1.sumCov === 0 && v1.tiles === 3 && v1.tilesInView, '');
  await clearSearch(); await fclick('#rows tr[data-key]:last-child .needs-trash'); await sleep(450); const v2 = await sumVis(); await shotN('88-6-toast-summary');
  atk(5, 'undo toast open: ' + v2.pops.join(' ') + '; covers end-line ' + v2.endCov + ', summary tiles ' + v2.tileCov + ', cells/headings ' + v2.cellCov, v2.pops.length === 1 && v2.endCov === 0 && v2.tileCov === 0 && v2.cellCov === 0, '');
  await fclick('#needsSearchInput'); await page.keyboard.type('سيت', { delay: 25 }); await sleep(800); const v3 = await sumVis(); await shotN('88-6-toast-list-summary');
  atk(5, 'toast + list together: ' + v3.pops.join(' ') + '; tops ' + v3.tops + '; end-line ' + v3.endCov + ', tiles ' + v3.tileCov + ', cells ' + v3.cellCov, v3.pops.length === 2 && v3.endCov === 0 && v3.tileCov === 0 && v3.cellCov === 0 && v3.tops[0] >= v3.tops[1] + 76, '');
  await clearSearch(); await fclick('#needsUndoBtn'); await sleep(400);
  /* ===== item 8 (orders): the summary cards are compact, the card hugs its content ===== */
  const dsO = await inF(() => { const rc = document.getElementById('needsRecap'), r = rc.getBoundingClientRect(), tl = [...rc.querySelectorAll('.nr-tiles > div')].map(t => Math.round(t.getBoundingClientRect().height)); let lb = 0; [...rc.children].forEach(c => { const b = c.getBoundingClientRect().bottom; if (b > lb) lb = b; }); return { tiles: tl, inside: Math.round(r.bottom - lb), card: Math.round(r.height), below: Math.round(innerHeight - r.bottom), vh: innerHeight }; });
  await shotN('88-8-orders');
  atk(7, 'orders summary cards: tile heights ' + JSON.stringify(dsO.tiles) + ' (was up to ~190), empty space inside the card under its last content ' + dsO.inside + ' px, card ' + dsO.card + ' px, page below the card ' + dsO.below + ' px', dsO.tiles.every(h => h <= 110) && dsO.inside <= 40, '');
  /* ===== item 3: every text of the search list ≥ 14 px with a readable contrast; and the whole screen ===== */
  await setRows(2); await clearSearch(); await fclick('#needsSearchInput'); await page.keyboard.type('تيست صفر', { delay: 25 }); await sleep(800);
  const lstA = await inF(new Function('return ' + textScan('#needsSearchDropdown')));
  await page.keyboard.press('Enter'); await sleep(500); const lstB = await inF(new Function('return ' + textScan('#needsSearchDropdown')));
  await shotN('88-3-list-text');
  const badF = [...lstA, ...lstB].filter(x => x[1] < 14), badC = [...lstA, ...lstB].filter(x => x[2] < 4.5);
  atk(2, 'search list (' + lstA.length + ' + ' + lstB.length + ' text boxes incl. badge, hint, warning banner): under 14px ' + JSON.stringify(badF) + ', contrast under 4.5 ' + JSON.stringify(badC), lstA.length > 4 && lstB.length > 4 && badF.length === 0 && badC.length === 0, '');
  await page.keyboard.press('Escape'); await clearSearch();
  const allScan = async (label) => { const a = await inF(new Function('return ' + textScan('body'))); return a.filter(x => x[1] < 14).map(x => label + ':' + x.join('~')); };
  let smalls = [...(await allScan('needs'))];
  await tab('receive'); await sleep(300); const rr = await rcvRect(); const rfs = await rr.rf.evaluate(new Function('return ' + textScan('body'))); smalls.push(...rfs.filter(x => x[1] < 14).map(x => 'receive:' + x.join('~')));
  await tab('history'); await sleep(500); smalls.push(...(await allScan('history')));
  atk(2, 'whole orders screen (طلب + استلام + سجل الفواتير): text under 14px: ' + JSON.stringify(smalls), smalls.length === 0, '');
  await tab('needs'); await sleep(400);
  /* ===== item 2: compare names the supplier ===== */
  await setRows(2);
  await inF(() => { const n = [...document.querySelectorAll('#rows tr[data-key] .needs-name')].map(e => e.textContent.trim()); localStorage.setItem('nova-rx-receipts-v1', JSON.stringify([{ id: 'RCV-T1', at: '2026-12-01T10:00:00.000Z', date: '2026-12-01', supplier: 'مخازن الأمل للأدوية', invoice: 'A-100', lines: [{ key: 'x', code: 'x', name: n[0], qty: 2, cost: 12.75 }] }])); });
  const cmp = [];
  for (let k = 1; k <= 2; k++) { await fclick('#rows tr[data-key]:nth-child(' + k + ') .needs-cmp'); await sleep(2200); cmp.push(await inF(() => ({ t: document.getElementById('offerRows').innerText.replace(/\s+/g, ' ').trim(), title: document.getElementById('offerTitle').textContent.trim() }))); await shotN('88-2-compare-' + k); await inF(() => document.getElementById('offers').close()); }
  atk(1, 'compare 1 «' + cmp[0].title + '»: ' + cmp[0].t.slice(0, 170), /12\.75/.test(cmp[0].t) && /مخازن الأمل للأدوية/.test(cmp[0].t) && /2026-12-01/.test(cmp[0].t), '');
  atk(1, 'compare 2 «' + cmp[1].title + '»: ' + cmp[1].t.slice(0, 170), /\d+\.\d\d ج\.م/.test(cmp[1].t) && /المورد مش متسجل/.test(cmp[1].t) && !/تعذر قراءة البيانات/.test(cmp[1].t), '');
  await inF(() => localStorage.removeItem('nova-rx-receipts-v1'));
  /* ===== item 7: Enter warning on real zero-stock / no-price / unknown-stock items ===== */
  await setRows(1); await clearSearch();
  const hintOf = () => inF(() => { const h = document.querySelector('#needsSearchDropdown .needs-dd-hint'), e = document.querySelector('#needsSearchDropdown .needs-dd-o.on .needs-dd-enter'), w = document.querySelector('#needsSearchDropdown .needs-dd-warn b'), st = document.querySelector('#needsSearchDropdown .needs-dd-o.on .needs-dd-stk'); return { hint: h ? h.textContent.trim() : null, tag: e ? e.textContent.trim() : null, warn: w ? w.textContent.trim() : null, stk: st ? st.textContent.trim() : null }; });
  const trial = async (q, mode, why) => {
    await clearSearch(); const n0 = await rowsN(); await fclick('#needsSearchInput'); await page.keyboard.type(q, { delay: 25 }); await sleep(700);
    const h0 = await hintOf(); await page.keyboard.press('Enter'); await sleep(600); const n1 = await rowsN(); const h1 = await hintOf();
    if (mode === 'risky') {
      await page.keyboard.press('Escape'); await sleep(400); const n2 = await rowsN();
      await clearSearch(); await fclick('#needsSearchInput'); await page.keyboard.type(q, { delay: 25 }); await sleep(700); await page.keyboard.press('Enter'); await sleep(400); await page.keyboard.press('Enter'); await sleep(700); const n3 = await rowsN();
      atk(6, '«' + q + '» (stock ' + h0.stk + '): hint «' + h0.hint + '» / tag «' + h0.tag + '»; 1st Enter → rows ' + n0 + '→' + n1 + ', banner «' + h1.warn + '», hint «' + h1.hint + '»; Esc → ' + n2 + '; Enter,Enter → ' + n3, n1 === n0 && n2 === n0 && n3 === n0 + 1 && !!h1.warn && h1.warn.includes(q) && h1.warn.includes(why) && /ينبّه/.test(h0.hint) && /ينبّه/.test(h0.tag) && /تاني يضيفه/.test(h1.hint), '');
    } else {
      atk(6, '«' + q + '» (stock shown «' + h0.stk + '» = unknown, not zero): hint «' + h0.hint + '» / tag «' + h0.tag + '»; one Enter adds at once rows ' + n0 + '→' + n1 + ', no banner (' + h1.warn + ')', n1 === n0 + 1 && !h1.warn && /Enter يضيفه/.test(h0.hint) && !/ينبّه/.test(h0.hint) && /يضيفه/.test(h0.tag), '');
    }
  };
  await trial('تيست صفر بسعر', 'risky', 'رصيده صفر');
  await trial('تيست بلا سعر', 'risky', 'مالوش سعر');
  await trial('تيست صفر وبلا', 'risky', 'ومالوش سعر');
  await trial('تيست رصيد مجهول', 'safe');
  await trial('تيست عادي', 'safe');
}
console.log('console errors:', JSON.stringify(errors.slice(0, 3)));
const bad = A.flat().filter(x => !x).length; console.log(bad ? `FAIL ${bad}` : 'ALL PASS ' + A.flat().length); await browser.close(); process.exit(bad ? 1 : 0);
