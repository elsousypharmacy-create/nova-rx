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
  /* ================= R90 S3: orders — empty totals, order checks, rejection messages, who prepared, leak hunt ================= */
  await inF(() => { window.NOVA_NEEDS_CATALOG = [{ id: 't-nop', code: '900002', name: 'تيست بلا سعر', stock: 5 }, { id: 't-ok', code: '900003', name: 'تيست عادي', stock: 5, price: 20 }]; });
  await tab('needs'); await sleep(600); await setRows(0); await sleep(500);
  const strip = () => inF(() => { const t = [...document.querySelectorAll('#needsRecap .nr-tiles b')].map(e => e.innerText.trim()); const r = document.getElementById('needsRecap'); const sum = document.getElementById('needsSum'); const b = document.getElementById('prepareOrderBtn'); return { rows: document.querySelectorAll('#rows tr[data-key]').length, tiles: t, recapVisible: !!(r && r.getClientRects().length), sum: sum && !sum.hidden ? sum.innerText.replace(/\s+/g, ' ') : '', btn: b.innerText.replace(/\s+/g, ' ').trim(), btnOff: b.disabled }; });
  const gateTxt = () => inF(() => { const d = document.getElementById('nxOrdGate'); return d && d.open ? d.innerText.replace(/\s+/g, ' ') : ''; });
  const gateBtn = async lab => { const b = await inF(l => { const d = document.getElementById('nxOrdGate'); const x = d && [...d.querySelectorAll('button')].find(e => e.innerText.trim() === l); if (!x) return null; const r = x.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }, lab); if (!b) return false; const o = await frOff(); await page.mouse.click(o[0] + b[0], o[1] + b[1]); await sleep(700); return true; };
  const drafts = () => ev(`let n=0; try{ n=JSON.parse(localStorage.getItem('nova.purchase.drafts')||localStorage.getItem('nova-rx-purchase-drafts-v1')||'[]').length }catch(e){} const keys=Object.keys(localStorage).filter(k=>/draft/i.test(k)&&!/تيست/.test(k)); return keys.map(k=>[k, (localStorage.getItem(k)||'').length])`);
  /* --- item 6: stale totals --- */
  atk(5, 'S3 empty order: strip shows zeros and the button says 0 (tiles ' + JSON.stringify((await strip()).tiles) + ')', JSON.stringify((await strip()).tiles) === JSON.stringify(['0', '0', '—']) && /0 صنف/.test((await strip()).btn), JSON.stringify(await strip()));
  await setRows(3); await sleep(500);
  const s3 = await strip(); M('3 rows', s3);
  let okAll = true; const trail = [];
  for (let n = 3; n >= 1; n--) {
    await fclick('#rows tr[data-key]:last-child .needs-trash'); await sleep(800);
    const s = await strip(); trail.push([n - 1, s.rows, s.tiles[0], (s.btn.match(/\d+/) || [''])[0]]);
    const want = String(n - 1);
    if (!(s.rows === n - 1 && (s.tiles[0] === want) && ((s.btn.match(/\d+/) || ['0'])[0] === want))) okAll = false;
    if (n - 1 === 0 && !(s.tiles[1] === '0' && s.tiles[2] === '—' && s.btnOff && !s.sum)) okAll = false;
  }
  M('delete one by one (left, rows, tile, button)', trail); await shotN('90-6-empty');
  atk(5, 'S3 deleting rows one by one: strip + button + table agree at every step and zero out in the same moment', okAll, JSON.stringify(trail));
  await fclick('#needsUndoBtn').catch(() => {});
  await setRows(0); await sleep(300);
  /* --- item 7 --- */
  await addBySearch('بانادول'); await sleep(500);
  { const q = await frm('#rows tr[data-key] [data-qty-val]'); const o = await frOff(); await page.mouse.click(o[0] + q[0] + q[2] / 2, o[1] + q[1] + q[3] / 2); await sleep(300); await page.keyboard.press('Control+a'); await page.keyboard.type('999', { delay: 20 }); await page.keyboard.press('Enter'); await sleep(600); }
  M('qty after 999', await qOf(0));
  const dBefore = await drafts();
  await fclick('#prepareOrderBtn'); await sleep(900);
  const g1 = await gateTxt(); M('999 gate', g1); await shotN('90-7-big-qty');
  atk(6, 'S3 qty 999: preparing stops at a warning that names the item, the quantity and the total', /بانادول/.test(g1) && /999/.test(g1) && /ج\.م/.test(g1), g1);
  await gateBtn('ارجع وعدّل');
  atk(6, 'S3 «ارجع وعدّل» prepares nothing (drafts unchanged)', JSON.stringify(await drafts()) === JSON.stringify(dBefore) && !(await gateTxt()), JSON.stringify([await drafts(), dBefore]));
  /* negative / zero / junk typed quantity */
  for (const [v, re, lab] of [['-5', /سالب/, 'negative'], ['0', /صفر/, 'zero'], ['abc', /مش مقبولة/, 'text']]) {
    const q = await frm('#rows tr[data-key] [data-qty-val]'); const o = await frOff(); await page.mouse.click(o[0] + q[0] + q[2] / 2, o[1] + q[1] + q[3] / 2); await sleep(300); await page.keyboard.press('Control+a'); await page.keyboard.type(v, { delay: 20 }); await page.keyboard.press('Enter'); await sleep(500);
    const m = await inF(() => { const e = document.getElementById('needsQtyMsg'); return e && !e.hidden ? e.innerText : ''; }); const q0 = await qOf(0);
    M('typed ' + lab, { msg: m, qty: q0 }); if (v === '-5') await shotN('90-7-negative');
    atk(6, 'S3 typed ' + lab + ' (' + v + ') is rejected with a clear message and the old quantity stays (qty ' + q0 + ')', re.test(m) && q0 === '999', m);
  }
  /* an item without a price blocks, naming itself */
  await setRows(0); await addBySearch('تيست بلا'); await sleep(500); if (!(await rowsN())) { await page.keyboard.press('Enter'); await sleep(900); }
  const nopri = await inF(() => document.querySelector('#rows tr[data-key]') ? document.querySelector('#rows tr[data-key]').innerText.replace(/\s+/g, ' ').slice(0, 140) : '');
  M('no-price row', nopri);
  await fclick('#prepareOrderBtn'); await sleep(900);
  const g2 = await gateTxt(); M('no-price gate', g2); await shotN('90-7-no-price');
  atk(6, 'S3 an item with no price blocks preparing and names itself', /تيست بلا سعر/.test(g2) && /من غير سعر/.test(g2) && !/أيوه/.test(g2), g2);
  await gateBtn('تمام، فهمت');
  /* a normal order passes with no friction */
  await setRows(0); await addBySearch('تيست عادي'); await sleep(500);
  await fclick('#prepareOrderBtn'); await sleep(1200);
  const g3 = await gateTxt(); const ds = await inF(() => { const d = document.getElementById('localDraftDialog'); return d && d.open ? d.innerText.replace(/\s+/g, ' ') : ''; });
  M('normal order', { gate: g3, dialog: ds.slice(0, 400) }); await shotN('90-7-normal');
  atk(6, 'S3 a normal order prepares with no warning dialog', !g3 && /متجهّز|اتحفظت|مسودة/.test(ds), g3 + ' || ' + ds);
  /* --- item 4: draft carries who prepared / who approved / when --- */
  atk(3, 'S3 the new draft names who prepared it, who approved the page and when', /جهّزها: منى علي/.test(ds) && /اعتمد الشاشة: هاني/.test(ds), ds);
  await inF(() => { const d = document.getElementById('localDraftDialog'); if (d && d.open) d.close(); });
  await inF(() => { (document.getElementById('tileDraftsBtn') || document.getElementById('phoneDraftsBtn')).click(); }); await sleep(700);
  const dl = await inF(() => { const d = document.getElementById('draftsList'); return d ? d.innerText.replace(/\s+/g, ' ') : ''; }); M('drafts list', dl.slice(0, 300)); await shotN('90-4-drafts');
  atk(3, 'S3 the drafts list shows the names and the time on the draft', /جهّزها: منى علي/.test(dl) && /اعتمد الشاشة: هاني/.test(dl), dl);
  await inF(() => { const d = document.getElementById('draftsDialog'); if (d && d.open) d.close(); });
  /* --- item 9: closed shift stops the order --- */
  await ev(`window.__sr = window.novaShiftReady; window.novaShiftReady = () => ({ open: false, name: '', ok: false }); return 1`);
  await setRows(0); await addBySearch('تيست عادي'); await sleep(500);
  const dB2 = await drafts();
  await fclick('#prepareOrderBtn'); await sleep(900);
  const g4 = await gateTxt(); await shotN('90-9-order-shift');
  atk(8, 'S3 closed shift: preparing an order stops and states the reason', /وردية/.test(g4) && JSON.stringify(await drafts()) === JSON.stringify(dB2), g4);
  await gateBtn('تمام، فهمت');
  await ev(`window.novaShiftReady = window.__sr; return 1`);
  /* --- item 8: leak hunt for profit / margin over the whole screen --- */
  const leak = async lab => { const txt = await inF(() => document.body.innerText.replace(/\s+/g, ' ')); const t2 = await ev(`return document.body.innerText.replace(/\\s+/g,' ')`); const re = /ربح|هامش|margin|profit|مكسب/i; const hit = [txt, t2].map(t => (t.match(new RegExp('.{0,30}(ربح|هامش|margin|profit|مكسب).{0,30}', 'i')) || [''])[0]).filter(Boolean); return { lab, hit }; };
  const hits = [];
  hits.push(await leak('needs'));
  await fclick('[data-action="compare"], [data-action="offers"]').catch(() => {}); await sleep(900); hits.push(await leak('compare')); await inF(() => { const d = document.getElementById('offers'); if (d && d.open) d.close(); });
  await fclick('#needsSearchInput'); await page.keyboard.type('بانا', { delay: 30 }); await sleep(900); hits.push(await leak('search')); await clearSearch();
  await tab('receive'); await sleep(700); await rClear(); await addR('بانادول'); hits.push(await leak('receive'));
  await tab('history'); await sleep(700); hits.push(await leak('history'));
  await ev(`Object.keys(localStorage).filter(k=>/تيست/.test(k)||/draft/i.test(k)&&/تيست/.test(localStorage.getItem(k)||'')).forEach(k=>localStorage.removeItem(k)); return 1`); await inF(() => { delete window.NOVA_NEEDS_CATALOG; });
  M('leak hunt', hits);
  atk(7, 'S3 leak hunt (needs · compare · search · receive · history): no profit / margin word anywhere', hits.every(h => !h.hit.length), JSON.stringify(hits));
}
console.log('console errors:', JSON.stringify(errors.slice(0, 3)));
const bad = A.flat().filter(x => !x).length; console.log(bad ? `FAIL ${bad}` : 'ALL PASS ' + A.flat().length); await browser.close(); process.exit(bad ? 1 : 0);
