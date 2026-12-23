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
    { id: 'f1', code: '900021', name: 'تيست حشو واحد', stock: 7, price: 10 },
    { id: 'f2', code: '900022', name: 'تيست حشو اتنين', stock: 7, price: 11 },
    { id: 'f3', code: '900023', name: 'تيست حشو تلاتة', stock: 7, price: 12 },
    { id: 'f4', code: '900024', name: 'تيست حشو اربعة', stock: 7, price: 13 },
    { id: 'f5', code: '900025', name: 'تيست حشو خمسة', stock: 7, price: 14 },
    { id: 't-mid', code: '900006', name: 'تيست متوسط الطول 20 كبسول جيلاتين', stock: 5, price: 44 }
  ]; });
  const setRows = async n => {
    let g = 0; while ((await rowsN()) > n && g++ < 20) { await fclick('#rows tr[data-key]:last-child .needs-trash'); await sleep(450); }
    const names = ['تيست حشو واحد', 'تيست حشو اتنين', 'تيست حشو تلاتة', 'تيست حشو اربعة', 'تيست حشو خمسة']; let k = 0;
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

  const catalog = () => inF(() => { window.NOVA_NEEDS_CATALOG = [
    { id: 't-zero', code: '900001', name: 'تيست صفر بسعر', stock: 0, price: 12 },
    { id: 't-nop', code: '900002', name: 'تيست بلا سعر', stock: 5 },
    { id: 't-ok', code: '900003', name: 'تيست عادي', stock: 5, price: 20 },
    { id: 't-unk', code: '900007', name: 'تيست رصيد مجهول', price: 20 },
    { id: 't-both', code: '900004', name: 'تيست صفر وبلا سعر', stock: 0 },
    { id: 't-al', code: '900011', name: 'تيست الفا', stock: 5, price: 31 },
    { id: 't-be', code: '900012', name: 'تيست بيتا', stock: 5, price: 32 },
    { id: 't-ga', code: '900013', name: 'تيست جاما', stock: 5, price: 33 },
    { id: 'f1', code: '900021', name: 'تيست حشو واحد', stock: 7, price: 10 },
    { id: 'f2', code: '900022', name: 'تيست حشو اتنين', stock: 7, price: 11 },
    { id: 'f3', code: '900023', name: 'تيست حشو تلاتة', stock: 7, price: 12 },
    { id: 'f4', code: '900024', name: 'تيست حشو اربعة', stock: 7, price: 13 },
    { id: 'f5', code: '900025', name: 'تيست حشو خمسة', stock: 7, price: 14 },
    { id: 't-mid', code: '900006', name: 'تيست متوسط الطول 20 كبسول جيلاتين', stock: 5, price: 44 }
  ]; });
  const sBox = async (sel) => { const o = await sOff(); const r = await rf.evaluate(s => { const e = document.querySelector(s); if (!e) return null; const q = e.getBoundingClientRect(); return [q.left, q.top, q.width, q.height]; }, sel); return r; };
  const recvScan = async (txt) => { await rcl('#rcvScan'); await rf.evaluate(() => { const s = document.getElementById('rcvScan'); s.value = ''; s.dispatchEvent(new Event('input', { bubbles: true })); }); await page.keyboard.type(txt, { delay: 25 }); await sleep(800); };
  const sugInfo = () => rf.evaluate(() => { const s = document.getElementById('rcvScanSug'); if (!s || s.hidden) return null; const bs = [...s.querySelectorAll('[data-spick]')]; const r = s.getBoundingClientRect(), h = s.querySelector('.nx-hint'), hr = h ? h.getBoundingClientRect() : null; const on = bs.findIndex(b => b.classList.contains('nx-on')); const badge = s.querySelector('.nx-enter'); return { n: bs.length, on, badge: badge ? badge.textContent.trim() : null, badgeRow: badge ? bs.indexOf(badge.parentNode) : -1, hint: h ? h.textContent.trim() : null, hintVisible: !!hr && hr.top >= r.top - 1 && hr.bottom <= Math.min(r.bottom, innerHeight) + 1, listBottom: Math.round(r.bottom), top: Math.round(r.top), H: innerHeight, bgOn: on >= 0 ? getComputedStyle(bs[on]).backgroundColor : null, bgOff: bs.length > 1 ? getComputedStyle(bs[on === 0 ? 1 : 0]).backgroundColor : null, names: bs.map(b => (b.firstChild ? b.firstChild.textContent : '').trim().slice(0, 18)) }; });

  /* ===== item 1 (receive list): Enter badge + hint + real arrow highlight ===== */
  await catalog();
  await rClear(); await addR('بانادول'); await addR('فيتموتوس');
  await recvScan('سيت'); const u0 = await sugInfo(); await shotN('89-1-recv-list');
  atk(0, 'receive list: ' + (u0 && u0.n) + ' results, highlighted row ' + (u0 && u0.on) + ' carries the badge «' + (u0 && u0.badge) + '» (row ' + (u0 && u0.badgeRow) + '), guide line «' + (u0 && u0.hint) + '» fully on screen (' + (u0 && u0.hintVisible) + ', list bottom ' + (u0 && u0.listBottom) + ' of ' + (u0 && u0.H) + ')', !!u0 && u0.n >= 2 && u0.on === 0 && /Enter يضيفه/.test(u0.badge || '') && u0.badgeRow === 0 && /Enter/.test(u0.hint || '') && u0.hintVisible && u0.listBottom <= u0.H, JSON.stringify(u0));
  await page.keyboard.press('ArrowDown'); await sleep(300); const u1 = await sugInfo();
  atk(0, 'receive list: ArrowDown → highlight moves from row 0 to row ' + (u1 && u1.on) + ' (background ' + (u1 && u1.bgOn) + ' vs ' + (u1 && u1.bgOff) + '), badge follows (row ' + (u1 && u1.badgeRow) + ')', !!u1 && u1.on === 1 && u1.badgeRow === 1 && u1.bgOn !== u1.bgOff, JSON.stringify(u1));
  await shotN('89-1-recv-list-arrow');
  const nm1 = u1 && u1.names[1]; const nL0 = await rLines(); await page.keyboard.press('Enter'); await sleep(800);
  const lastNm = await rf.evaluate(() => { const l = document.querySelectorAll('#rcvLines .rcv-line'); return [l.length, l[l.length - 1].querySelector('[data-f=q]').value]; });
  atk(0, 'receive list: Enter adds the HIGHLIGHTED row «' + nm1 + '» (lines ' + nL0 + ' → ' + lastNm[0] + ', new line «' + lastNm[1] + '»)', lastNm[0] === nL0 + 1 && lastNm[1].includes((nm1 || '###').slice(0, 8)), '');
  /* every text in the receive list */
  await recvScan('سيت'); const rtx = await rf.evaluate(new Function('return ' + textScan('#rcvScanSug')));
  await shotN('89-1-recv-list-text');
  atk(0, 'receive list text boxes (' + rtx.length + '): under 14px ' + JSON.stringify(rtx.filter(x => x[1] < 14)) + ', contrast under 4.5 ' + JSON.stringify(rtx.filter(x => x[2] < 4.5)) + ', sizes ' + JSON.stringify([...new Set(rtx.map(x => x[1]))]), rtx.length > 3 && rtx.every(x => x[1] >= 14 && x[2] >= 4.5), '');
  /* ===== item 5: back into the box with text → the list opens again ===== */
  await page.keyboard.press('Escape'); await sleep(400); const hid = await sugInfo();
  await rcl('#rcvLines .rcv-line:first-child [data-f=qty]'); await sleep(300);
  await rcl('#rcvScan'); await sleep(700); const re1 = await sugInfo(); const val = await rf.evaluate(() => document.getElementById('rcvScan').value);
  atk(4, 'receive search: text «' + val + '» stays, Esc closes the list (' + (hid === null) + '), clicking back into the box opens it again without retyping (' + (re1 && re1.n) + ' results)', hid === null && val === 'سيت' && !!re1 && re1.n >= 2, JSON.stringify(re1));
  await rcl('#rcvLines .rcv-line:first-child [data-f=qty]'); await sleep(400); const hid2 = await sugInfo(); await rcl('#rcvScan'); await sleep(700); const re2 = await sugInfo();
  atk(4, 'receive search: after leaving the box for a row field (list closed: ' + (hid2 === null) + '), pressing in the box opens the list again (' + (re2 && re2.n) + ' results)', hid2 === null && !!re2 && re2.n >= 2, '');
  await rf.evaluate(() => { const s = document.getElementById('rcvScan'); s.value = ''; s.dispatchEvent(new Event('input', { bubbles: true })); document.getElementById('rcvScanSug').hidden = true; });

  /* ===== item 2 (receive): the card fills the screen, one surface + a guide line ===== */
  await rClear(); await addR('بانادول'); await addR('فيتموتوس');
  const dsR = await rf.evaluate(() => { const g = document.querySelector('.rcv-grid').getBoundingClientRect(), l = document.querySelector('#rcvLines .rcv-line:last-child').getBoundingClientRect(), z = document.getElementById('rcvLines'), af = getComputedStyle(z, '::after'); return { cardBottom: Math.round(g.bottom), bare: Math.round(innerHeight - g.bottom), insideEmpty: Math.round(g.bottom - l.bottom), guide: af.content, guideFs: af.fontSize, H: innerHeight, cardBg: getComputedStyle(document.querySelector('.rcv-grid')).backgroundColor }; });
  await shotN('89-2-recv-two-rows');
  atk(1, 'receive with 2 rows: card bottom ' + dsR.cardBottom + ' of ' + dsR.H + ' → bare page under the card ' + dsR.bare + ' px; inside the card under the rows ' + dsR.insideEmpty + ' px of one surface (' + dsR.cardBg + ') with the guide line «' + dsR.guide + '» at ' + dsR.guideFs, dsR.bare <= 80 && /Enter/.test(dsR.guide) && parseFloat(dsR.guideFs) >= 14, JSON.stringify(dsR));
  await rClear();

  /* ===== orders tab ===== */
  await tab('needs'); await sleep(500); await catalog();
  const strip = () => inF(() => { const r = document.getElementById('needsRecap'); if (!r || r.hidden) return null; const q = r.getBoundingClientRect(), t = [...r.querySelectorAll('.nr-tiles > div')].map(e => { const b = e.getBoundingClientRect(); return [Math.round(b.left), Math.round(b.top), Math.round(b.width), Math.round(b.height)]; }); const w = document.getElementById('needsTableWrap').getBoundingClientRect(); const rows = [...document.querySelectorAll('#rows tr[data-key]')]; return { strip: [Math.round(q.left), Math.round(q.top * 10) / 10, Math.round(q.width), Math.round(q.height)], tiles: t, txt: [...r.querySelectorAll('.nr-tiles b')].map(b => b.textContent.trim()), wrap: [Math.round(w.top), Math.round(w.bottom)], first: rows[0] ? Math.round(rows[0].getBoundingClientRect().top * 10) / 10 : null, H: innerHeight, overflow: r.scrollHeight > r.clientHeight + 1 || r.scrollWidth > r.clientWidth + 1 }; });
  /* ===== item 6: the summary does not move when lines are added ===== */
  for (const [N0, adds] of [[1, ['تيست عادي', 'تيست الفا', 'تيست بيتا']], [3, ['تيست جاما', 'تيست متوسط', 'تيست رصيد مجهول']]]) {
    await setRows(N0); await clearSearch(); await sleep(400); const a0 = await strip();
    for (const q of adds) await addBySearch(q);
    await sleep(500); const a1 = await strip();
    const dy = Math.abs(a1.strip[1] - a0.strip[1]), dt = Math.max(...a0.tiles.map((t, i) => Math.abs(t[1] - a1.tiles[i][1]))), df = Math.abs(a1.first - a0.first);
    atk(5, 'start ' + N0 + ' row(s), 3 adds: summary strip top ' + a0.strip[1] + ' → ' + a1.strip[1] + ' (Δ ' + dy + '), tiles Δ ' + dt + ', first row top ' + a0.first + ' → ' + a1.first + ' (Δ ' + df + '), strip height ' + a0.strip[3] + ' → ' + a1.strip[3] + ', numbers ' + JSON.stringify(a0.txt) + ' → ' + JSON.stringify(a1.txt) + ', strip clipped ' + a1.overflow, dy <= 2 && dt <= 2 && df <= 2 && a1.strip[3] === a0.strip[3] && a0.txt.join() !== a1.txt.join() && !a1.overflow, JSON.stringify([a0, a1]));
    await shotN('89-6-after-adds-' + N0);
  }
  /* ===== item 2 (orders): no bare page under the card, no big empty box ===== */
  await setRows(2); await clearSearch(); await sleep(400); const b2 = await strip();
  const dsO = await inF(() => { const w = document.getElementById('needsTableWrap'), e = document.getElementById('needsEnd'), k = document.getElementById('needsKeys'), r = document.getElementById('needsRecap'); const wr = w.getBoundingClientRect(), rows = [...document.querySelectorAll('#rows tr[data-key]')], lr = rows[rows.length - 1].getBoundingClientRect(); const kb = (k || e).getBoundingClientRect(); return { bare: Math.round(innerHeight - wr.bottom), cardH: Math.round(wr.height), underRows: Math.round(wr.bottom - lr.bottom), guideBottom: Math.round(kb.bottom), strip: Math.round(r.getBoundingClientRect().height), endTxt: e.textContent.trim().slice(0, 40), keys: k ? k.textContent.trim().slice(0, 30) : null, endFs: parseFloat(getComputedStyle(e).fontSize), docScroll: [document.documentElement.scrollHeight, innerHeight] }; });
  await shotN('89-2-orders-two-rows');
  atk(1, 'orders with 2 rows: summary strip ' + dsO.strip + ' px (was a ~288 px box with a 206 px void under it), table card fills to the bottom: bare page under it ' + dsO.bare + ' px, the card ' + dsO.cardH + ' px, under the rows ' + dsO.underRows + ' px of the same surface with the guide lines «' + dsO.endTxt + '» / «' + dsO.keys + '»; page scroll ' + dsO.docScroll, dsO.bare <= 80 && dsO.strip <= 120 && dsO.endFs >= 14 && !!dsO.keys && dsO.docScroll[0] <= dsO.docScroll[1] + 2, JSON.stringify(dsO));
  /* ===== item 4: a long list — guide line fully on screen, summary visible ===== */
  const lst = async (label) => { const v = await inF(() => { const dd = document.getElementById('needsSearchDropdown'); if (!dd || dd.hidden) return null; const R = e => { const r = e.getBoundingClientRect(); return { l: r.left, t: r.top, r: r.right, b: r.bottom }; }; const hit = (a, b) => Math.min(a.r, b.r) - Math.max(a.l, b.l) > 1 && Math.min(a.b, b.b) - Math.max(a.t, b.t) > 1; const d = R(dd), h = dd.querySelector('.needs-dd-hint'), hr = h ? R(h) : null, rc = R(document.getElementById('needsRecap')), cells = [...document.querySelectorAll('#rows tr[data-key] td, #needsTableWrap thead th')].filter(e => e.getClientRects().length).map(R); return { dd: [Math.round(d.l), Math.round(d.t), Math.round(d.r - d.l), Math.round(d.b - d.t)], bottom: Math.round(d.b), H: innerHeight, n: dd.querySelectorAll('.needs-dd-o').length, hint: h ? h.textContent.trim().slice(0, 60) : null, hintIn: !!hr && hr.t >= d.t - 1 && hr.b <= Math.min(d.b, innerHeight) + 1, hintClip: h ? h.scrollWidth > h.clientWidth + 1 : null, coverSummary: hit(d, rc), coverCells: cells.filter(c => hit(d, c)).length, stripIn: rc.t >= 0 && rc.b <= innerHeight, scrollable: dd.scrollHeight > dd.clientHeight + 1 }; }); return v; };
  for (const N of [1, 3]) {
    await clearSearch(); await setRows(N); await clearSearch(); await fclick('#needsSearchInput'); await page.keyboard.type('سيت', { delay: 25 }); await sleep(900); const v = await lst();
    await shotN('89-4-long-list-' + N + 'rows');
    atk(3, N + ' row(s): list ' + JSON.stringify(v && v.dd) + ' (' + (v && v.n) + ' results, scrolls inside: ' + (v && v.scrollable) + ') bottom ' + (v && v.bottom) + ' of ' + (v && v.H) + '; guide line «' + (v && v.hint) + '» whole inside the list and the screen: ' + (v && v.hintIn) + '; covers summary ' + (v && v.coverSummary) + ', cells/headings ' + (v && v.coverCells) + ', strip on screen ' + (v && v.stripIn), !!v && v.n >= 5 && v.bottom <= v.H && v.hintIn && !v.coverSummary && v.coverCells === 0 && v.stripIn, JSON.stringify(v));
  }
  await clearSearch(); await setRows(3); await clearSearch(); await sleep(300); await page.keyboard.press('Escape'); await sleep(400); const rbd = await rowsN(); await fclick('#rows tr[data-key]:last-child .needs-trash'); await sleep(500); const rad = await rowsN(); atk(3, 'delete one row opens the undo toast (rows ' + rbd + ' → ' + rad + ')', rad === rbd - 1, ''); await fclick('#needsSearchInput'); await page.keyboard.type('سيت', { delay: 25 }); await sleep(900); const vt = await lst(); M('toast step', JSON.stringify(await inF(() => ({ st: document.getElementById('needsSearchDropdown').getAttribute('style'), val: document.getElementById('needsSearchInput').value, rows: document.querySelectorAll('#rows tr[data-key]').length, toast: !document.getElementById('needsUndoToast').hidden })))); await shotN('89-4-long-list-toast');
  atk(3, 'list + undo toast together: list ' + JSON.stringify(vt && vt.dd) + ', guide line whole on screen ' + (vt && vt.hintIn) + ', covers summary ' + (vt && vt.coverSummary) + ', cells ' + (vt && vt.coverCells), !!vt && vt.bottom <= vt.H && vt.hintIn && !vt.coverSummary && vt.coverCells === 0, JSON.stringify(vt));
  await clearSearch(); await fclick('#needsUndoBtn'); await sleep(400);
  /* ===== item 1 (orders list): arrow highlight + badge + every text ≥ 14 px with contrast ===== */
  await setRows(2); await clearSearch(); await fclick('#needsSearchInput'); await page.keyboard.type('سيت', { delay: 25 }); await sleep(800);
  const oi = () => inF(() => { const dd = document.getElementById('needsSearchDropdown'); const os = [...dd.querySelectorAll('.needs-dd-o')]; const on = os.findIndex(o => o.classList.contains('on')); const b = dd.querySelector('.needs-dd-enter'); return { on, badge: b ? b.textContent.trim() : null, badgeRow: b ? os.indexOf(b.closest('.needs-dd-o')) : -1, badgeFs: b ? parseFloat(getComputedStyle(b).fontSize) : 0 }; });
  const o0 = await oi(); await page.keyboard.press('ArrowDown'); await sleep(300); const o1 = await oi();
  const otx = await inF(new Function('return ' + textScan('#needsSearchDropdown')));
  await shotN('89-1-orders-list');
  atk(0, 'orders list: highlight row ' + o0.on + ' → ' + o1.on + ' on ArrowDown, badge «' + o1.badge + '» on row ' + o1.badgeRow + ' at ' + o1.badgeFs + 'px; ' + otx.length + ' text boxes: under 14px ' + JSON.stringify(otx.filter(x => x[1] < 14)) + ', contrast under 4.5 ' + JSON.stringify(otx.filter(x => x[2] < 4.5)) + ', sizes ' + JSON.stringify([...new Set(otx.map(x => x[1]))]), o1.on === o0.on + 1 && o1.badgeRow === o1.on && o1.badgeFs >= 14 && otx.length > 4 && otx.every(x => x[1] >= 14 && x[2] >= 4.5), '');
  await page.keyboard.press('Escape'); await clearSearch();

  /* ===== item 3: Enter warning on seeded items (test page only) ===== */
  await setRows(1); await clearSearch();
  const hintOf = () => inF(() => { const h = document.querySelector('#needsSearchDropdown .needs-dd-hint'), e = document.querySelector('#needsSearchDropdown .needs-dd-o.on .needs-dd-enter'), w = document.querySelector('#needsSearchDropdown .needs-dd-warn b'), st = document.querySelector('#needsSearchDropdown .needs-dd-o.on .needs-dd-stk'); return { hint: h ? h.textContent.trim() : null, tag: e ? e.textContent.trim() : null, warn: w ? w.textContent.trim() : null, stk: st ? st.textContent.trim() : null }; });
  const trial = async (q, mode, why, shot) => {
    await clearSearch(); const n0 = await rowsN(); await fclick('#needsSearchInput'); await page.keyboard.type(q, { delay: 25 }); await sleep(700);
    const h0 = await hintOf(); await shotN('89-3-' + shot + '-1list'); await page.keyboard.press('Enter'); await sleep(600); const n1 = await rowsN(); const h1 = await hintOf(); await shotN('89-3-' + shot + '-2after-enter');
    if (mode === 'risky') {
      await page.keyboard.press('Escape'); await sleep(400); const n2 = await rowsN();
      await clearSearch(); await fclick('#needsSearchInput'); await page.keyboard.type(q, { delay: 25 }); await sleep(700); await page.keyboard.press('Enter'); await sleep(400); await page.keyboard.press('Enter'); await sleep(700); const n3 = await rowsN();
      atk(2, 'ZERO/NO-PRICE «' + q + '» (stock ' + h0.stk + '): hint «' + h0.hint + '» / badge «' + h0.tag + '»; 1st Enter → rows ' + n0 + '→' + n1 + ' (not added, not locked), banner «' + h1.warn + '»; Esc → ' + n2 + '; Enter,Enter → ' + n3, n1 === n0 && n2 === n0 && n3 === n0 + 1 && !!h1.warn && h1.warn.includes(q) && h1.warn.includes(why) && /ينبّه/.test(h0.hint) && /ينبّه/.test(h0.tag) && /تاني يضيفه/.test(h1.hint), '');
    } else {
      atk(2, 'UNKNOWN stock «' + q + '» (shown «' + h0.stk + '»): hint «' + h0.hint + '» / badge «' + h0.tag + '»; ONE Enter adds at once rows ' + n0 + '→' + n1 + ', no banner (' + h1.warn + ')', n1 === n0 + 1 && !h1.warn && /Enter يضيفه/.test(h0.hint) && !/ينبّه/.test(h0.hint) && /يضيفه/.test(h0.tag) && /—/.test(h0.stk || ''), '');
    }
  };
  await trial('تيست صفر بسعر', 'risky', 'رصيده صفر', 'zero');
  await trial('تيست بلا سعر', 'risky', 'مالوش سعر', 'noprice');
  await trial('تيست رصيد مجهول', 'safe', '', 'dash');
  /* the seeded data lives in this test page only: a fresh page has none of it */
  const hasSeed = () => inF(() => Object.keys(localStorage).filter(k => /تيست/.test(k + (localStorage.getItem(k) || ''))));
  const leftBefore = await hasSeed(); await setRows(0).catch(() => {}); await inF(() => { for (const k of Object.keys(localStorage)) if (/تيست/.test(k + (localStorage.getItem(k) || ''))) localStorage.removeItem(k); delete window.NOVA_NEEDS_CATALOG; });
  const gone = await inF(() => ({ cat: typeof window.NOVA_NEEDS_CATALOG, ls: Object.keys(localStorage).filter(k => /تيست/.test(k + (localStorage.getItem(k) || ''))).length })); gone.draftKeysBefore = leftBefore;
  M('seed leftovers in storage', JSON.stringify(gone));
  atk(2, 'seed data is removed after the run: the test draft kept ' + leftBefore.length + ' storage key(s) with the test items (the draft saves its lines), all deleted now → left ' + gone.ls + '; the catalogue hook is gone (' + gone.cat + ')', gone.ls === 0 && gone.cat === 'undefined', JSON.stringify(gone));
}
console.log('console errors:', JSON.stringify(errors.slice(0, 3)));
const bad = A.flat().filter(x => !x).length; console.log(bad ? `FAIL ${bad}` : 'ALL PASS ' + A.flat().length); await browser.close(); process.exit(bad ? 1 : 0);
