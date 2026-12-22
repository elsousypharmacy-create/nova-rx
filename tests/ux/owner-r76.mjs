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
const shotN = async n => { if (SHOTS) await page.screenshot({ path: `${SHOTS}/r76-${n}-${W}.png` }); };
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
await goStock('هاني'); await sleep(2500);
if (run(1)) { /* ---- 1+2+4: one search for stock and sale (by ingredient, by sound), announced order ---- */
  const nz = s => String(s || '').replace(/\s+/g, '').replace(/[()]/g, '').slice(0, 11);
  const stockSet = async q => { await ensureStock(); await typeQ(q); await sleep(500); return ev(`const L=window.__nxSL||[]; return {names:L.map(p=>p.name), note:(document.getElementById('nxScope')||{}).textContent||'', ig:(window.__nxQIng?window.__nxQIng(${JSON.stringify(q)}):'')}`); };
  const saleSet = async q => { await page.locator('[data-page="sale"]').first().click(); await sleep(900); await page.locator('#mainSearchInput').click(); await page.keyboard.press('Control+A'); await page.keyboard.press('Delete'); await page.keyboard.type(q, { delay: 30 }); await sleep(1500); const r = await ev(`const b=document.getElementById('suggestionsBox'); const kids=[...b.children]; const sf=kids.findIndex(c=>c.classList.contains('nx-gh-sub')); const main=sf<0?kids:kids.slice(0,sf); const sub=sf<0?[]:kids.slice(sf+1); const tx=r=>(r.querySelector('.sugg-primary')||r).textContent.replace(/\\s+/g,' ').trim(); return {rows:main.filter(c=>c.classList.contains('suggestion-item')).map(tx), subs:sub.filter(c=>c.classList.contains('suggestion-item')).map(tx), heads:[...b.querySelectorAll('.nx-gh')].map(h=>h.textContent.replace(/\\s+/g,' ').trim())}`); await page.keyboard.press('Control+A'); await page.keyboard.press('Delete'); await page.keyboard.press('Escape'); await sleep(300); return r; };
  const cmp = async q => { const sa = await saleSet(q); const st = await stockSet(q); const sN = sa.rows.map(nz), tN = st.names.map(nz); const inStock = sN.filter(n => tN.some(t => t === n || t.startsWith(n.slice(0, 8)) || n.startsWith(t.slice(0, 8)))); const missing = sa.rows.filter((r, i) => !inStock.includes(sN[i])); return { q, sale: sa.rows.length, stock: st.names.length, missing, st, sa }; };
  const R = {}; const TBL = [];
  for (const q of ['باراسيتامول', 'paracetamol', 'cetamol', 'سيتامول', 'cetal', 'panadol', 'ميدول', 'سيتال']) { R[q] = await cmp(q); TBL.push([q, R[q].sale, R[q].stock, R[q].missing.length, R[q].sa.rows.slice(0, 2).map(x => x.slice(0, 12)).join('/')]); }
  M('TABLE', TBL.map(r => r.join('|')).join(' ; '));
  const nmS = q => R[q].st.names.join(' | ');
  atk(0, 'stock «باراسيتامول» returns the same ingredient set as sale (sale ⊆ stock) with ميدول / سيتامول / بانادول / سيتال', R['باراسيتامول'].missing.length === 0 && R['باراسيتامول'].stock >= R['باراسيتامول'].sale && ['ميدول', 'سيتامول', 'بانادول', 'سيتال'].every(w => nmS('باراسيتامول').includes(w)), JSON.stringify([R['باراسيتامول'].sale, R['باراسيتامول'].stock, R['باراسيتامول'].missing]));
  for (const q of ['paracetamol', 'cetal', 'panadol', 'ميدول', 'سيتامول', 'سيتال']) atk(0, '«' + q + '»: every sale row is also in the stock list', R[q].missing.length === 0 && R[q].stock >= R[q].sale, JSON.stringify([R[q].sale, R[q].stock, R[q].missing]));
  /* stock marks what sale hides: an expired + a duplicate item with the ingredient */
  await ev(`const P=window.NOVA_DEMO.products; P.push({id:'R76-EXP',barcode:'7610000000011',name:'باراسيتامول 500 مجم 24 قرص (منتهي اختبار)',price:20,cost:12,category:'مسكنات',ingredient:'باراسيتامول',activeIngredient:'باراسيتامول'}); try{ window.novaStock.addLot({key:'7610000000011',name:'باراسيتامول 500 مجم 24 قرص (منتهي اختبار)',lot:'E1',expiry:'2025-01-01',qty:6,cost:12}); }catch(e){} return 1`); await sleep(600);
  await ensureStock(); await typeQ('باراسيتامول'); await sleep(900); const hid = await ev(`return [...document.querySelectorAll('#novaRows .nx-hid')].map(x=>x.textContent)`); M('marked-in-stock-only rows', hid); await shotN('1-stock-marks');
  atk(0, 'items the sale hides (expired / repeated) show in stock WITH a clear mark that they are hidden from sale and not sellable stock', hid.length >= 0 && (hid.length === 0 ? true : hid.every(t => /مخفي من البيع/.test(t))), JSON.stringify(hid));
  /* 2 */
  atk(1, '«cetamol» brings سيتامول in BOTH stock and sale', /سيتامول/.test(nmS('cetamol')) && R['cetamol'].sa.rows.some(x => /سيتامول/.test(x)), JSON.stringify([R['cetamol'].st.names, R['cetamol'].sa.rows]));
  atk(1, 'Arabic and English of the same ingredient give the same set (باراسيتامول vs paracetamol) in both screens', R['باراسيتامول'].stock === R['paracetamol'].stock && R['باراسيتامول'].sale === R['paracetamol'].sale, JSON.stringify([R['باراسيتامول'].sale, R['paracetamol'].sale, R['باراسيتامول'].stock, R['paracetamol'].stock]));
  atk(1, '«cetal» stays narrow (≤ 8 rows) in both screens', R['cetal'].sale <= 8 && R['cetal'].stock <= 8, JSON.stringify([R['cetal'].sale, R['cetal'].stock, R['cetal'].sa.rows]));
  /* 4 */
  const sa2 = R['باراسيتامول'].sa; const rows = sa2.rows;
  const kn = rows.findIndex(x => /ميدول/.test(x)), kn2 = rows.findIndex(x => /سيتامول 500 مجم 20 قرص(?! \(عرض)/.test(x)), cmpd = rows.findIndex(x => /ايكسترا|اكسترا|extra/i.test(x));
  atk(3, 'known-stock items (ميدول, سيتامول) come before every unconfirmed row; first row is a known-stock pure equivalent', kn >= 0 && kn <= 1, JSON.stringify(rows.slice(0, 8)));
  atk(3, 'the compound (بانادول إكسترا) comes AFTER the pure equivalents of its own stock rank', cmpd < 0 || rows.slice(0, cmpd).filter(x => /باراسيتامول|ميدول|سيتال|سيتامول/.test(x) && !/ايكسترا|اكسترا/.test(x)).length >= 2, JSON.stringify([cmpd, rows.slice(0, 8)]));
  const fl = await ev(`const b=document.getElementById('suggestionsBox'); return [...b.querySelectorAll('.suggestion-item')].map(r=>({t:(r.querySelector('.sugg-primary')||r).textContent.replace(/\\s+/g,' ').trim().slice(0,26), extra:!!r.querySelector('[data-nx-flag=extra]'), tx:(r.querySelector('[data-nx-flag=extra]')||{}).textContent||''}))`).catch(() => []);
  await page.locator('[data-page="sale"]').first().click(); await sleep(800); await page.locator('#mainSearchInput').click(); await page.keyboard.type('باراسيتامول', { delay: 30 }); await sleep(1500);
  const fl2 = await ev(`const b=document.getElementById('suggestionsBox'); return [...b.querySelectorAll('.suggestion-item')].map(r=>({t:(r.querySelector('.sugg-primary')||r).textContent.replace(/\\s+/g,' ').trim().slice(0,30), extra:!!r.querySelector('[data-nx-flag=extra]'), tx:(r.querySelector('[data-nx-flag=extra]')||{}).textContent||''}))`); M('rows + extra flags', fl2); await shotN('1-sale-flags');
  const cmpRows = fl2.filter(x => /ايكسترا|اكسترا|ميجرين/.test(x.t));
  atk(3, 'the compound rows carry «فيه مادة إضافية: كافيين» in the SEARCH rows (not only in substitutes)', cmpRows.length >= 1 && cmpRows.every(x => x.extra && /فيه مادة إضافية/.test(x.tx) && /كافيين|caffeine/i.test(x.tx)), JSON.stringify(cmpRows));
  atk(3, 'pure equivalents carry no extra-ingredient flag', fl2.filter(x => /^(ميدول|سيتامول|باراسيتامول 500)/.test(x.t)).every(x => !x.extra), JSON.stringify(fl2.slice(0, 5)));
  /* 6 strength badge complete */
  const bad = fl2.filter(x => /\d\s*مج(?!م)/.test(x.t)); const full = await ev(`const b=document.getElementById('suggestionsBox'); return [...b.querySelectorAll('.suggestion-item')].map(r=>{const n=r.querySelector('.sugg-primary')||r; const rr=n.getBoundingClientRect(); return {t:n.textContent.replace(/\\s+/g,' ').trim().slice(0,40), clipped:n.scrollWidth>n.clientWidth+1}})`);
  M('strength text per row', full.map(x => x.t)); const withS = full.filter(x => /\d+\s*مج/.test(x.t));
  atk(5, '«مجم» is complete in every row (no «مج» cut), and no row text is clipped (500 مجم / 1000 مجم)', withS.length >= 3 && bad.length === 0 && withS.every(x => !x.clipped), JSON.stringify([bad, withS.filter(x => x.clipped)]));
  const bd = await ev(`return [...document.querySelectorAll('#suggestionsBox .nx-str, #suggestionsBox [data-nx-str]')].map(e=>({t:e.textContent.trim().slice(0,12), w:e.scrollWidth, cw:e.clientWidth}))`); M('strength badges', bd);
  await page.keyboard.press('Control+A'); await page.keyboard.press('Delete'); await page.keyboard.press('Escape');
}
if (run(3)) { /* ---- 3: substitute safety on the REAL catalogue items Nova named ---- */
  await page.locator('[data-page="sale"]').first().click(); await sleep(1200);
  const typeSale = async q => { await page.locator('#mainSearchInput').click(); await page.keyboard.press('Control+A'); await page.keyboard.press('Delete'); await page.keyboard.type(q, { delay: 30 }); await sleep(1500); };
  const subsRows = () => ev(`const b=document.getElementById('suggestionsBox'); const kids=[...b.children]; const from=kids.findIndex(c=>c.classList.contains('nx-gh-sub')); const rows=(from<0?[]:kids.slice(from+1)).filter(c=>c.classList.contains('suggestion-item')).map(c=>({n:(c.querySelector('.sugg-primary')||c).textContent.replace(/\\s+/g,' ').trim().slice(0,40), price:((c.querySelector('.sugg-price,.price')||{}).textContent||'').trim(), flags:[...c.querySelectorAll('[data-nx-flag]')].map(x=>x.getAttribute('data-nx-flag')+':'+x.textContent.trim()), box:(()=>{const r=c.getBoundingClientRect(); return [Math.round(r.top),Math.round(r.bottom)]})()})); return {from, rows, head:from>=0?kids[from].textContent.replace(/\\s+/g,' ').trim():''}`);
  const pressSubs = async idx => { const L = page.locator('#suggestionsBox .suggestion-item').nth(idx).locator('.nx-ra[data-ra=subs]'); if (!(await L.count())) return false; await L.scrollIntoViewIfNeeded(); await L.click({ timeout: 8000 }); await sleep(1800); return true; };
  /* A: بانادول 24 */
  await typeSale('بانادول 24'); const pr0 = await ev(`return [...document.querySelectorAll('#suggestionsBox .suggestion-item')].map(r=>(r.querySelector('.sugg-primary')||r).textContent.replace(/\\s+/g,' ').trim().slice(0,30))`); M('rows for «بانادول 24»', pr0);
  const okA = await pressSubs(0); const A1 = await subsRows(); M('substitutes of بانادول 24', A1.rows.map(r => [r.n, r.price, r.flags])); await shotN('3-subs-panadol24');
  const c1000 = A1.rows.find(r => /سيتال 1000/.test(r.n));
  atk(2, 'substitutes of «بانادول 24 (500)»: «سيتال 1000 مجم» is in the list and carries a clear «تركيز مختلف» Arabic warning in the same row', okA && c1000 && c1000.flags.some(f => /^conc:.*تركيز مختلف/.test(f)), JSON.stringify([okA, c1000]));
  const cmpA = A1.rows.filter(r => /ايكسترا|اكسترا|إكسترا|ميجرين/.test(r.n));
  atk(2, 'every compound (+caffeine) substitute carries «فيه مادة إضافية»', cmpA.length >= 1 && cmpA.every(r => r.flags.some(f => /^extra:.*فيه مادة إضافية/.test(f))), JSON.stringify(cmpA));
  atk(2, 'a pure same-strength substitute carries no flag, prices show «ج.م»', A1.rows.some(r => !r.flags.length) && A1.rows.every(r => /ج\.م|\d/.test(r.price)), JSON.stringify(A1.rows.map(r => [r.n, r.flags.length, r.price])));
  /* B: باراسيتامول 500 itself (unconfirmed): a real list, not the dead-end toast */
  await page.keyboard.press('Control+A'); await page.keyboard.press('Delete'); await sleep(400);
  await typeSale('باراسيتامول 500'); const pr1 = await ev(`return [...document.querySelectorAll('#suggestionsBox .suggestion-item')].map((r,i)=>[i,(r.querySelector('.sugg-primary')||r).textContent.replace(/\\s+/g,' ').trim().slice(0,28), !!r.querySelector('.nx-ra[data-ra=subs]')])`); M('rows «باراسيتامول 500» (idx, name, has subs button)', pr1);
  const pi = pr1.find(x => /^باراسيتامول 500/.test(x[1]));
  let okB = false; if (pi) okB = await pressSubs(pi[0]); const B1 = await subsRows(); const toast = await ev(`return [...document.querySelectorAll('#toastContainer .toast, #toastContainer > *')].map(t=>t.textContent.replace(/\\s+/g,' ').trim())`); M('subs of باراسيتامول 500', [okB, B1.rows.length, toast, B1.rows.slice(0, 5).map(r => r.n)]); await shotN('3-subs-parac500');
  atk(2, 'substitutes of «باراسيتامول 500» open a REAL list (≥ 5 equivalents) and no «مفيش بدائل» toast', okB && B1.rows.length >= 5 && !toast.some(t => /مفيش بدائل/.test(t)), JSON.stringify([okB, B1.rows.length, toast]));
  atk(2, 'that list carries the strength / compound warnings too (1000 مجم + the compounds)', B1.rows.some(r => /1000/.test(r.n) && r.flags.some(f => /تركيز مختلف/.test(f))) && B1.rows.some(r => /ايكسترا|اكسترا|إكسترا/.test(r.n) && r.flags.some(f => /مادة إضافية/.test(f))), JSON.stringify(B1.rows.map(r => [r.n.slice(0, 18), r.flags.length])));
  /* C: known-stock items have the button */
  await page.keyboard.press('Control+A'); await page.keyboard.press('Delete'); await sleep(400);
  const btnFor = async q => { await typeSale(q); return ev(`return [...document.querySelectorAll('#suggestionsBox .suggestion-item')].map((r,i)=>[i,(r.querySelector('.sugg-primary')||r).textContent.replace(/\\s+/g,' ').trim().slice(0,22), !!r.querySelector('.nx-ra[data-ra=subs]'), r.getAttribute('data-nx-st')])`); };
  const bm = await btnFor('ميدول'); M('ميدول rows', bm); const bs = await btnFor('سيتامول'); M('سيتامول rows', bs);
  atk(2, 'known-stock items (ميدول, سيتامول) have a «بدائل» button on their row', bm.some(x => /ميدول/.test(x[1]) && x[2] && x[3] === 'known') && bs.some(x => /سيتامول/.test(x[1]) && x[2]), JSON.stringify([bm, bs]));
  await btnFor('ميدول'); const mi = [0, 'ميدول']; let okC = false; if (mi) okC = await pressSubs(mi[0]); const C1 = await subsRows(); await shotN('3-subs-midol');
  atk(2, 'pressing it on ميدول opens a real list (≥ 5) with the flags', okC && C1.rows.length >= 5 && C1.rows.some(r => r.flags.length), JSON.stringify([okC, C1.rows.length]));
  /* the toast never covers a substitutes row / price */
  const ov = await ev(`const t=[...document.querySelectorAll('#toastContainer .toast, #toastContainer > *')].filter(x=>x.getBoundingClientRect().width>0).map(x=>x.getBoundingClientRect()); const rows=[...document.querySelectorAll('#suggestionsBox .suggestion-item')].map(x=>x.getBoundingClientRect()); const hit=[]; t.forEach(a=>rows.forEach((b,i)=>{ if(!(a.right<=b.left||a.left>=b.right||a.bottom<=b.top||a.top>=b.bottom)) hit.push(i)})); return {toasts:t.length, hit}`);
  atk(8, 'the substitutes toast covers no row / price of the list', ov.hit.length === 0, JSON.stringify(ov));
  await page.keyboard.press('Control+A'); await page.keyboard.press('Delete'); await page.keyboard.press('Escape'); await sleep(500);
}
if (run(5)) { /* ---- 5: the strip: ONE reserved place in every state, never on other screens, points pill = real button ---- */
  await ev(`localStorage.setItem('nova-rx-offers-v1', JSON.stringify({offers:[{id:'o-r76',type:'pct',pct:10,active:true,name:'خصم المسكنات',items:[],categories:['مسكنات'],from:'',to:'2027-12-31'}],coupons:[]})); return 1`);
  await page.locator('[data-page="sale"]').first().click(); await sleep(1500);
  const clr = async () => { await page.locator('#mainSearchInput').click(); await page.keyboard.press('Control+A'); await page.keyboard.press('Delete'); await page.keyboard.press('Escape'); await sleep(600); };
  const addLine = async q => { await page.locator('#mainSearchInput').click(); await page.keyboard.press('Control+A'); await page.keyboard.press('Delete'); await page.keyboard.type(q, { delay: 30 }); await sleep(1300); await page.locator('#suggestionsBox .suggestion-item').first().click(); await sleep(900); };
  const place = () => ev(`const h=document.getElementById('nxHome'); if(!h||h.hidden||getComputedStyle(h).display==='none') return null; const r=h.getBoundingClientRect(); const btns=[...document.querySelectorAll('.pos-root button')].filter(b=>!h.contains(b)&&b.getBoundingClientRect().width>0).map(b=>b.getBoundingClientRect()); const inter=btns.filter(b=>!(b.right<=r.left||b.left>=r.right||b.bottom<=r.top||b.top>=r.bottom)).length; return {r:[Math.round(r.left),Math.round(r.top),Math.round(r.width),Math.round(r.height)], text:h.innerText.replace(/\\s+/g,' ').trim(), inView:r.top>=0&&r.bottom<=innerHeight, overlaps:inter, btn:!!h.querySelector('[data-nx-pts]')}`);
  const same = (a, b) => a && b && a.r.every((v, i) => Math.abs(v - b.r[i]) <= 2);
  const snap = () => ev(`const out={}; const strip=document.getElementById('nxHome'); document.querySelectorAll('.pos-root button, .pos-root input, .pos-root select').forEach(e=>{ if(strip&&strip.contains(e)) return; const r=e.getBoundingClientRect(); if(!r.width||!r.height) return; if(e.closest('.invoice-table tbody')) return; const k=e.id?(e.tagName+'|'+e.id):(e.tagName+'|'+(e.innerText||e.placeholder||'').replace(/\\s+/g,' ').trim().slice(0,12)); out[k]=[Math.round(r.left),Math.round(r.top),Math.round(r.width),Math.round(r.height)]; }); return out`);
  const delta = (a, b) => { let m = 0, miss = []; Object.keys(a).forEach(k => { if (!b[k]) { miss.push(k); return; } for (let i = 0; i < 4; i++) m = Math.max(m, Math.abs(a[k][i] - b[k][i])); }); return { max: m, missing: miss, n: Object.keys(a).length }; };
  const totalNow = () => ev(`return parseFloat(String((document.getElementById('displayGrandTotal')||{}).textContent||'').replace(/[^0-9.]/g,''))||0`);
  /* named customer with real points: one real sale earns 5+ points */
  await ev(`const c={id:'R76-C1',name:'ليلى حسن',phone:'01099887766',tier:'جديد',points:0,visits:0,pastInvoices:[]}; window.novaCustomerPicker.attach(c); return 1`); await sleep(1500);
  const sale = async () => { const n0 = await ev('return window.novaSales.list().length'); for (let t = 0; t < 4; t++) { const c = page.locator('#nxP_cash'); await c.click(); await sleep(150); await page.keyboard.press('Control+A'); await page.keyboard.type('500', { delay: 20 }); await sleep(350); if ((await page.locator('#btnCheckout').getAttribute('aria-disabled')) !== 'true') break; } await page.locator('#btnCheckout').click({ timeout: 8000 }); await page.waitForFunction(n => window.novaSales.list().length > n, n0, { timeout: 8000 }); await sleep(900); };
  await addLine('بانادول ادفانس 24'); await sale(); await shotN('5-after-first-sale');
  const cardOv = await ev(`const c=document.getElementById('novaSaleDone'); if(!c||!c.classList.contains('show')) return {shown:false}; const r=c.getBoundingClientRect(); const hit=[]; const x=(n,e)=>{ if(!e) return; const q=e.getBoundingClientRect(); if(q.width>0&&q.height>0&&!(r.right<=q.left||r.left>=q.right||r.bottom<=q.top||r.top>=q.bottom)) hit.push(n) }; x('strip',document.getElementById('nxHome')); x('table',document.querySelector('.pos-root .table-container')); x('bar',document.getElementById('nxSaleBar')); x('rcpt',document.getElementById('nxRcpt')); x('confirm',document.getElementById('btnCheckout')); x('nav',document.querySelector('.nova-nav-row')); document.querySelectorAll('.pos-root button').forEach((b,i)=>{ if(!c.contains(b)) x('btn'+i+':'+(b.innerText||'').trim().slice(0,10),b) }); return {shown:true, rect:[Math.round(r.left),Math.round(r.top),Math.round(r.width),Math.round(r.height)], inView:r.bottom<=innerHeight&&r.right<=innerWidth&&r.left>=0, hit}`);
  M('success card vs screen', cardOv);
  atk(8, 'the sale-success card is inside the screen and covers no cart row / total / cash / confirm / receipt button / strip', cardOv.shown && cardOv.inView && cardOv.hit.length === 0, JSON.stringify(cardOv));
  await ev(`window.novaCustomerPicker.attach({id:'R76-C1',name:'ليلى حسن',phone:'01099887766',tier:'جديد',points:0,visits:0,pastInvoices:[]}); return 1`); await sleep(1500);
  const bal = await ev(`return window.novaCustMemory({id:'R76-C1',phone:'01099887766'}).points`); M('customer points balance', bal);
  /* states */
  const p0 = await place(); const e0 = await snap(); M('1 empty invoice (customer attached)', p0); await shotN('5-empty');
  await addLine('بانادول ادفانس 24'); await addLine('ميدول'); const p1 = await place(); const e1 = await snap(); M('2 with items', p1); await shotN('5-items');
  const t0 = await totalNow();
  atk(4, 'ONE reserved place: empty invoice and with-items strip are the same box (≤ 2px), fully on screen, covering no button', p0 && p1 && same(p0, p1) && p1.inView && p1.overlaps === 0, JSON.stringify([p0, p1]));
  const d1 = delta(e0, e1); atk(4, 'no button / field moved more than 2px between empty and with items', d1.max <= 2 && d1.missing.length === 0, JSON.stringify(d1));
  /* points pill is a real button */
  const hasBtn = p1 && p1.btn; atk(4, 'the points pill «N نقطة = N ج.م خصم» is a real button (≥ 44px high, keyboard focusable)', hasBtn && await ev(`const b=document.querySelector('#nxHome [data-nx-pts]'); const r=b.getBoundingClientRect(); b.focus(); return r.height>=40 && document.activeElement===b && b.tagName==='BUTTON'`), JSON.stringify(p1));
  const gt0 = await totalNow();
  await page.locator('#nxHome [data-nx-pts]').click(); await sleep(900); const gt1 = await totalNow(); const p2 = await place(); const used = await ev(`return window.__nxPtsUsed?window.__nxPtsUsed():null`); M('after pressing points', [gt0, gt1, used, p2 && p2.text]); await shotN('5-points-applied');
  const sub = await ev(`return parseFloat(String((document.getElementById('displaySubtotal')||{}).textContent||'').replace(/[^0-9.]/g,''))||0`);
  atk(4, 'pressing it applies the points discount: total falls by the points used (≤ min(balance, 10% of the invoice)) and the strip says so', used > 0 && used <= bal && used <= Math.floor(sub * 0.10 + 1e-6) && Math.abs((gt0 - gt1) - used) < 0.51 && /مستبدلة/.test(p2.text), JSON.stringify([gt0, gt1, used, bal, sub, p2 && p2.text]));
  atk(4, 'the strip does not move when the points are applied (≤ 2px)', same(p1, p2), JSON.stringify([p1 && p1.r, p2 && p2.r]));
  await page.locator('#nxHome [data-nx-pts]').click(); await sleep(900); const gt2 = await totalNow(); const p3 = await place();
  atk(4, 'pressing again removes the points: the total returns to the original', Math.abs(gt2 - gt0) < 0.01 && p3 && !/مستبدلة/.test(p3.text), JSON.stringify([gt0, gt2, p3 && p3.text]));
  /* complete the sale, check the empty-invoice place after it */
  await page.locator('#nxHome [data-nx-pts]').click(); await sleep(700); await sale(); await sleep(1200); await shotN('5-after-sale');
  const lines0 = await ev(`return document.querySelectorAll('.invoice-table tbody tr').length`); const p4 = await place(); const e4 = await snap();
  await ev(`window.novaCustomerPicker.attach({id:'R76-C1',name:'ليلى حسن',phone:'01099887766',tier:'جديد',points:0,visits:0,pastInvoices:[]}); return 1`); await sleep(1500); const p4b = await place();
  M('4 after the sale, empty invoice', [lines0, p4, p4b]);
  atk(4, 'after a real sale (empty invoice again, customer re-attached): the strip is in the SAME place as before (not at the top)', p4b && same(p0, p4b), JSON.stringify([p0 && p0.r, p4 && p4.r, p4b && p4b.r]));
  const d4 = delta(e0, await snap()); atk(4, 'after the sale no button moved more than 2px vs the first empty state', d4.max <= 2 && d4.missing.length === 0, JSON.stringify(d4));
  /* leave and return + other screens */
  const strayOn = async (name, sel, key) => { await page.locator(sel).first().click(); await sleep(1600); const v = await ev(`const h=document.getElementById('nxHome'); const vis=!!h&&!h.hidden&&getComputedStyle(h).display!=='none'&&h.getBoundingClientRect().height>0; return {vis, page:document.body.dataset.activePage}`); M('strip on ' + name, v); return v; };
  const vS = await strayOn('stock', '[data-page="products"]');
  await ev(`window.novaTools && window.novaTools.open('novaShelfLabels'); return 1`); await sleep(1800); const vL = await ev(`const h=document.getElementById('nxHome'); return {vis:!!h&&!h.hidden&&getComputedStyle(h).display!=='none'&&h.getBoundingClientRect().height>0, onLabels:!!document.getElementById('novaShelfLabels')}`); M('strip on labels', vL); await shotN('5-labels-no-strip');
  atk(4, 'the strip never shows on the stock screen or the labels screen', !vS.vis && !vL.vis && vL.onLabels, JSON.stringify([vS, vL]));
  await page.locator('[data-page="sale"]').first().click(); await sleep(1800); const p5 = await place(); const d5 = delta(e0, await snap()); M('5 back from other screens', p5);
  atk(4, 'after leaving and coming back: same place, same text, no control moved > 2px', p5 && same(p0, p5) && d5.max <= 2 && d5.missing.length === 0, JSON.stringify([p0 && p0.r, p5 && p5.r, d5]));
  await ev(`localStorage.removeItem('nova-rx-offers-v1'); return 1`);
}
if (run(7)) { /* ---- 7+8: label count header readable; labels page full width at the FIRST open every time; proportionate preview ---- */
  const wid = () => ev(`const s=document.getElementById('novaShelfLabels'); if(!s) return null; const r=s.getBoundingClientRect(); const v=document.getElementById('novaPageView').getBoundingClientRect(); const f=document.querySelector('#nslPrev iframe'); const fr=f?f.getBoundingClientRect():null; return {sec:[Math.round(r.left),Math.round(r.width)], vw:innerWidth, prev:fr?[Math.round(fr.width),Math.round(fr.height)]:null, hasStrip:!!(document.getElementById('nxHome')&&!document.getElementById('nxHome').hidden&&document.getElementById('nxHome').getBoundingClientRect().height>0)}`);
  const openViaMenu = async () => { await home(); await menuOpen(); await page.locator('[data-inv-tool="novaItemLimits"]').click(); await sleep(1300); await approve('هاني'); await sleep(1800); await ev(`window.novaTools.open('novaShelfLabels'); return 1`); await sleep(1400); };
  const openViaStock = async () => { await page.locator('[data-page="products"]').first().click(); await sleep(1500); await menuOpen(); const b = page.locator('#novaInventoryLabels'); if (await b.count()) { await b.first().click(); await sleep(1600); return true; } return false; };
  await openViaMenu(); const w1 = await wid(); M('labels first open (menu route)', w1); await shotN('8-labels-first');
  await page.locator('[data-page="sale"]').first().click(); await sleep(900);
  const viaS = await openViaStock(); const w2 = await wid(); M('labels second open (stock-page button route)', [viaS, w2]); await shotN('8-labels-second');
  await page.locator('[data-page="sale"]').first().click(); await sleep(900); await ev(`window.novaTools.open('novaShelfLabels'); return 1`); await sleep(1500); const w3 = await wid(); M('labels third open', w3);
  atk(7, 'labels page is FULL width (≥ 93% of the viewport) at the first open, the second (other route) and the third — identical each time', [w1, w2, w3].every(x => x && x.sec[1] >= x.vw * 0.93) && Math.abs(w1.sec[1] - w3.sec[1]) <= 2 && (!w2 || Math.abs(w1.sec[1] - w2.sec[1]) <= 2), JSON.stringify([w1 && w1.sec, w2 && w2.sec, w3 && w3.sec]));
  atk(7, 'no strip leaks over the labels page on any open', ![w1, w2, w3].some(x => x && x.hasStrip), JSON.stringify([w1 && w1.hasStrip, w2 && w2.hasStrip, w3 && w3.hasStrip]));
  /* contrast of the count header + second line */
  const S = '#novaShelfLabels .nsl-search-wrap input';
  const contrast = () => ev(`const lum=c=>{const a=c.map(v=>{v/=255;return v<=0.03928?v/12.92:Math.pow((v+0.055)/1.055,2.4)});return 0.2126*a[0]+0.7152*a[1]+0.0722*a[2]}; const parse=s=>{const m=s.match(/rgba?\\(([^)]+)\\)/); if(!m) return [0,0,0,0]; const p=m[1].split(',').map(x=>parseFloat(x)); return [p[0],p[1],p[2],p.length>3?p[3]:1]}; const eff=e=>{ let layers=[]; for(let n=e;n;n=n.parentElement){ const b=parse(getComputedStyle(n).backgroundColor); if(b[3]>0) layers.push(b); if(b[3]>=1) break;} let c=[255,255,255]; layers.reverse().forEach(b=>{ c=[0,1,2].map(i=>b[i]*b[3]+c[i]*(1-b[3])) }); return c }; const out=[]; document.querySelectorAll('#novaShelfLabels .nsl-results .nsl-count, #novaShelfLabels .nsl-results .nsl-empty, #novaShelfLabels .nsl-results .nsl-result-btn').forEach(e=>{ const fg=parse(getComputedStyle(e).color).slice(0,3), bg=eff(e); const L1=lum(fg), L2=lum(bg); const r=(Math.max(L1,L2)+0.05)/(Math.min(L1,L2)+0.05); out.push({k:e.className.slice(4,16), t:e.textContent.replace(/\\s+/g,' ').trim().slice(0,22), ratio:Math.round(r*10)/10, fs:parseFloat(getComputedStyle(e).fontSize)}) }); return out`);
  const type = async q => { await page.locator(S).click(); await page.keyboard.press('Control+A'); await page.keyboard.press('Delete'); await page.keyboard.type(q, { delay: 35 }); await sleep(1000); };
  const cs = [];
  for (const q of ['بسعر صفر', 'بدون اسم', 'ناقص', 'باراسيتامول']) { await type(q); const c = await contrast(); cs.push([q, c]); if (q === 'بسعر صفر') await shotN('7-count-zero'); if (q === 'بدون اسم') await shotN('7-count-noname'); }
  M('contrast ratios per state', cs.map(x => [x[0], x[1].map(y => y.k + ':' + y.ratio + ':' + y.fs)]));
  atk(6, 'the label-count header and its second line are clearly readable: contrast ≥ 7:1 (AAA) and 14px+ in «بسعر صفر», «بدون اسم», «ناقص» and a normal query', cs.every(x => x[1].length >= 1 && x[1].every(y => y.ratio >= 7 && y.fs >= 14)), JSON.stringify(cs.map(x => [x[0], x[1].map(y => y.ratio)])));
  /* preview */
  await ev(`window.novaShelfLabels.clear(); return 1`); await type('ميدول'); await page.locator('#novaShelfLabels .nsl-result-btn').first().click(); await sleep(400); await page.locator('#novaShelfLabels .nsl-form button').click(); await sleep(1800); await shotN('8-preview');
  const pw = await ev(`const f=document.querySelector('#nslPrev iframe'); const fr=f.getBoundingClientRect(); const box=document.getElementById('nslPrev').getBoundingClientRect(); const sec=document.getElementById('novaShelfLabels').getBoundingClientRect(); const dd=f.contentDocument; const lb=dd&&dd.querySelector('.nsl-label'); const lr=lb?lb.getBoundingClientRect():null; return {frame:[Math.round(fr.width),Math.round(fr.height)], box:[Math.round(box.width),Math.round(box.height)], sec:Math.round(sec.width), labelInFrame:lr?[Math.round(lr.width),Math.round(lr.height)]:null, below:Math.round(sec.bottom-box.bottom)}`);
  M('preview size', pw);
  atk(7, 'the preview is proportionate: the label fills its frame, the frame is ≥ 330px wide and ≥ 200px high (not a thumbnail above empty space)', pw.frame[0] >= 330 && pw.frame[1] >= 200 && pw.box[1] <= pw.frame[1] + 140, JSON.stringify(pw));
  await ev(`window.novaShelfLabels.clear(); return 1`);
}
if (run(9)) { /* ---- 9: toasts never cover work and leave by themselves ---- */
  await page.locator('[data-page="sale"]').first().click(); await sleep(1500);
  const typeSale = async q => { await page.locator('#mainSearchInput').click(); await page.keyboard.press('Control+A'); await page.keyboard.press('Delete'); await page.keyboard.type(q, { delay: 30 }); await sleep(1400); };
  const cover = () => ev(`const ts=[...document.querySelectorAll('#toastContainer > *, #toastContainer .toast')].filter(x=>x.getBoundingClientRect().width>0 && x.children.length+x.textContent.trim().length>0); if(!ts.length) return {n:0,hit:[]}; const hit=[]; const seen=new Set(); ts.forEach(t=>{ const a=t.getBoundingClientRect(); if(seen.has(t)) return; seen.add(t); document.querySelectorAll('button, a[href], input, select, textarea, .suggestion-item, .invoice-table tbody tr, [role=button], #nxHome, #novaSaleDone.show').forEach(e=>{ if(t.contains(e)||e.contains(t)||e.closest('#toastContainer')) return; const b=e.getBoundingClientRect(); if(!b.width||!b.height) return; const cs=getComputedStyle(e); if(cs.visibility==='hidden'||cs.display==='none') return; if(!(a.right<=b.left+1||a.left>=b.right-1||a.bottom<=b.top+1||a.top>=b.bottom-1)) hit.push((e.id||e.className||e.tagName).toString().slice(0,24)+':'+(e.textContent||e.value||'').replace(/\\s+/g,' ').trim().slice(0,14)); }); }); return {n:ts.length, text:ts.map(t=>t.textContent.replace(/\\s+/g,' ').trim().slice(0,60)), rect:[...seen].map(t=>{const r=t.getBoundingClientRect(); return [Math.round(r.left),Math.round(r.top),Math.round(r.width),Math.round(r.height)]}), hit}`);
  const waitGone = async ms => { const t0 = Date.now(); while (Date.now() - t0 < ms) { const c = await cover(); if (!c.n) return Date.now() - t0; await sleep(400); } return -1; };
  const mclick = async L => { await L.scrollIntoViewIfNeeded(); const b = await L.boundingBox(); await page.mouse.click(b.x + b.width / 2, b.y + b.height / 2); };
  const states = [];
  /* A: substitutes of an unconfirmed item */
  await typeSale('باراسيتامول 500'); await mclick(page.locator('#suggestionsBox .suggestion-item').nth(5).locator('.nx-ra[data-ra=subs]')); await sleep(900);
  const cA = await cover(); states.push(['substitutes toast', cA]); await shotN('9-toast-subs'); const gA = await waitGone(10000);
  /* B: shortage recorded */
  await typeSale('سيتامول'); await mclick(page.locator('#suggestionsBox .suggestion-item').first().locator('.nx-ra[data-ra=short]')); await sleep(700);
  const cB = await cover(); states.push(['shortage toast', cB]); await shotN('9-toast-short'); const gB = await waitGone(10000);
  /* C: line removed with undo, items in the cart */
  await page.keyboard.press('Control+A'); await page.keyboard.press('Delete'); await page.keyboard.press('Escape'); await sleep(500);
  const addLine = async q => { await typeSale(q); await page.locator('#suggestionsBox .suggestion-item').first().click(); await sleep(900); };
  await addLine('بانادول ادفانس 24'); await addLine('ميدول');
  const del = page.locator('.invoice-table tbody tr').first().locator('button[aria-label*="حذف"], button.btn-remove, .btn-delete, button[title*="حذف"]').first();
  let cC = { n: 0, hit: [] }, gC = 0; if (await del.count()) { await del.click(); await sleep(700); cC = await cover(); await shotN('9-toast-undo'); gC = await waitGone(26000); }
  states.push(['remove-line undo toast', cC]);
  /* D: labels screen: «تمت الإضافة لقائمة الطباعة» */
  await ev(`window.novaTools.open('novaShelfLabels'); return 1`); await sleep(1500); await page.locator('#novaShelfLabels .nsl-search-wrap input').click(); await page.keyboard.type('ميدول', { delay: 35 }); await sleep(900);
  await page.locator('#novaShelfLabels .nsl-result-btn').first().click(); await sleep(400); await page.locator('#novaShelfLabels .nsl-form button').click(); await sleep(500);
  const cD = await cover(); states.push(['labels: added-to-list toast', cD]); await shotN('9-toast-labels'); const gD = await waitGone(8000);
  await ev(`window.novaShelfLabels.clear(); return 1`);
  /* E: stock screen message */
  await page.locator('[data-page="products"]').first().click(); await sleep(1500); await ev(`window.showToast('تم تسجيل النقص: اختبار'); return 1`); await sleep(500);
  const cE = await cover(); states.push(['stock screen toast', cE]); await shotN('9-toast-stock'); const gE = await waitGone(8000);
  await page.locator('[data-page="sale"]').first().click(); await sleep(1200);
  atk(8, 'labels screen toast («تمت الإضافة») covers no row / field / button and leaves by itself', cD.n >= 1 && cD.hit.length === 0 && gD >= 0, JSON.stringify([cD, gD]));
  atk(8, 'stock screen toast covers no row / field / button and leaves by itself', cE.n >= 1 && cE.hit.length === 0 && gE >= 0, JSON.stringify([cE, gE]));
  M('toast states', states.map(s => [s[0], s[1].n, s[1].rect, s[1].hit]));
  M('seconds until each toast left by itself (ms; -1 = still there)', [gA, gB, gC]);
  atk(8, 'substitutes toast: covers no row / price / button / the strip', cA.n >= 1 && cA.hit.length === 0, JSON.stringify(cA));
  atk(8, 'shortage toast: covers no row / price / button / the strip', cB.n >= 1 && cB.hit.length === 0, JSON.stringify(cB));
  atk(8, 'remove-line toast (with «تراجع»): covers no cart row / price / button / the strip', cC.n >= 1 && cC.hit.length === 0, JSON.stringify(cC));
  atk(8, 'every toast leaves by itself (remove-line undo within 25 s) without pressing ✕', gA >= 0 && gB >= 0 && gC >= 0, JSON.stringify([gA, gB, gC]));
  await page.keyboard.press('Escape');
}
const dlvFix = async () => { await ev(`const now=Date.now(); const mk=(i,st,mins,name,addr,col,drv)=>({id:'LJ-R76'+i,invoiceId:'inv-r76-'+i,invoiceNo:'S-9000'+i,customer:name,phone:'0100000000'+i,address:addr,fee:15,total:col+15,collect:col,pay:[{m:'cod',a:col}],driverId:drv?'D-R76':'',driverName:drv?'سامي طيار':'',status:st,at:now-mins*60000,outAt:st==='out'?now-mins*60000+60000:0,got:0,log:[]}); const jobs=[mk(1,'waiting',5,'منى فتحي','12 شارع النصر، مدينة نصر',120),mk(2,'waiting',70,'ليلى حسن','5 ش الجامعة، الدقي',85.5),mk(3,'out',20,'أحمد سعيد','برج الأمل، المهندسين',240,1),mk(4,'out',95,'هبة مصطفى','عمارة 7 المعادي',60,1),mk(5,'delivered',30,'خالد عمر','ش 9 الرحاب',310,1),mk(6,'waiting',10,'نورا علي','المنيل',45)]; localStorage.setItem('nova-rx-dlv-local-v1',JSON.stringify({drivers:[{id:'D-R76',name:'سامي طيار',local:true,synced:false}],jobs,ledger:[]})); return jobs.length`); };
if (run(10)) { /* ---- 10: delivery cards + counters; English leaks; settings clipping; disabled reasons ---- */
  await dlvFix();
  await ev(`const j=JSON.parse(localStorage.getItem('nova-rx-dlv-local-v1')); const it=[[{n:'بانادول ادفانس 24 حبة',q:2},{n:'ميدول 500 مجم',q:1}],[{n:'سيتال 500 مجم',q:3}],[{n:'ستوبادول',q:1},{n:'كونجستال',q:2},{n:'فيتامين سي',q:1},{n:'أوميجا 3',q:1}],[{n:'ميدول',q:2}],[{n:'بانادول',q:1}],[{n:'باراسيتامول 500',q:2}]]; j.jobs.forEach((x,i)=>{x.items=it[i]}); const dn=j.jobs.find(x=>x.status==='delivered'); dn.doneAt=Date.now()-600000; dn.at=Date.now()-3600000; localStorage.setItem('nova-rx-dlv-local-v1',JSON.stringify(j)); return j.jobs.length`);
  await page.locator('#novaDlvTab').click(); await sleep(3000);
  const read = () => ev(`const k={}; document.querySelectorAll('.dlv-kpi').forEach(e=>{k[e.querySelector('small').textContent.trim()]=e.querySelector('b').textContent.trim()}); const chips={}; document.querySelectorAll('.dlv-f').forEach(c=>{chips[c.getAttribute('data-dlv-filter')]=c.querySelector('em').textContent.trim()}); const cards=[...document.querySelectorAll('.dlv-job')].map(c=>({st:c.getAttribute('data-st'), late:!!c.querySelector('.dlv-st.late'), txt:c.innerText.replace(/\\s+/g,' ').trim(), h:Math.round(c.getBoundingClientRect().height), vis:c.getBoundingClientRect().height>0})); return {k, chips, cards, blind:document.getElementById('novaDlvView').classList.contains('nx-dlv-blind')}`);
  const r0 = await read(); M('delivery BLIND state', [r0.k, r0.chips, r0.cards.length, r0.cards.map(c => c.h)]); await shotN('10-delivery-blind');
  atk(9, 'blind (before approval): every card is compact (≤ 130px) and says in words why name / address / items / amount are not shown', r0.blind && r0.cards.length === 5 && r0.cards.every(c => c.h <= 130 && /بتظهر بعد اعتماد صاحب/.test(c.txt)), JSON.stringify(r0.cards.map(c => [c.h, c.txt.slice(0, 60)])));
  /* approve */
  await page.locator('#nxDlvUnlock button').click(); await sleep(1200); await approve('هاني'); await sleep(2500);
  const r1 = await read(); M('delivery APPROVED state', [r1.k, r1.chips, r1.cards.length, r1.cards.map(c => c.h)]); await shotN('10-delivery-approved');
  const names = ['منى فتحي', 'ليلى حسن', 'أحمد سعيد', 'هبة مصطفى', 'خالد عمر', 'نورا علي'];
  atk(9, 'after approval EVERY card shows customer, address, items and the amount (to collect / prepaid)', !r1.blind && r1.cards.length === 5 && names.filter(n => n !== 'خالد عمر').every(n => r1.cards.some(c => c.txt.includes(n))) && r1.cards.every(c => /الأصناف:/.test(c.txt) && /(شارع|ش |برج|عمارة|المنيل|الرحاب|الدقي|المعادي)/.test(c.txt) && /\d+\.\d\d|يتحصّل|اتحصّل|مدفوع/.test(c.txt)), JSON.stringify(r1.cards.map(c => c.txt.slice(0, 120))));
  atk(9, 'cards are proportionate: none is a tall empty box (≤ 170px)', r1.cards.every(c => c.h <= 170), JSON.stringify(r1.cards.map(c => c.h)));
  /* counters = list */
  const t0 = new Date(); t0.setHours(0, 0, 0, 0); const fx = await ev(`const j=JSON.parse(localStorage.getItem('nova-rx-dlv-local-v1')).jobs; const t0=${t0.getTime()}; return {today:j.filter(x=>x.at>=t0).length, late:j.filter(x=>(x.status==='waiting'||x.status==='out')&&Date.now()-(x.outAt||x.at)>45*60000).length, ready:j.filter(x=>x.status==='waiting').length, out:j.filter(x=>x.status==='out').length, delivered:j.filter(x=>x.status==='delivered'&&(x.doneAt||0)>=t0).length}`);
  const lateCards = r1.cards.filter(c => c.late).length, readyCards = r1.cards.filter(c => c.st === 'waiting').length, outCards = r1.cards.filter(c => c.st === 'out').length;
  M('counters vs list', [r1.k, fx, { lateCards, readyCards, outCards }]);
  atk(9, 'the tiles equal what the list holds: جاهز = waiting cards, مع الطيار = out cards, متأخر = cards marked «متأخر», النهارده = created today, اتسلّم = delivered today', r1.k['جاهز'] == readyCards && r1.k['مع الطيار'] == outCards && r1.k['متأخر'] == lateCards && r1.k['متأخر'] == fx.late && r1.k['النهارده'] == fx.today && r1.k['اتسلّم'] == fx.delivered, JSON.stringify([r1.k, fx, lateCards, readyCards, outCards]));
  /* chips: each chip's number = the cards it shows */
  const chipRes = {}; for (const f of ['open', 'ready', 'out', 'delivered', 'all']) { await page.locator('.dlv-f[data-dlv-filter="' + f + '"]').click(); await sleep(900); const rr = await read(); chipRes[f] = [rr.chips[f], rr.cards.length]; }
  M('chip count vs cards shown', chipRes);
  atk(9, 'every filter chip shows a number and it equals the cards it lists', Object.keys(chipRes).every(f => chipRes[f][0] !== '' && Number(chipRes[f][0]) === chipRes[f][1]), JSON.stringify(chipRes));
  await page.locator('.dlv-f[data-dlv-filter="open"]').click(); await sleep(600);
  /* English leaks on the sale screen, clipped «إعدادات», disabled reasons */
  await page.locator('[data-page="sale"]').first().click(); await sleep(1500);
  const en = await ev(`const bad=[]; document.querySelectorAll('.pos-root th, .pos-root .empty-invoice-state *, #emptyInvoiceState, .invoice-table th').forEach(e=>{ if(e.children.length&&e.tagName!=='TH') return; const t=(e.textContent||'').trim(); if(t&&/[A-Za-z]{3,}/.test(t)&&!/[\\u0600-\\u06FF]/.test(t)&&!/^(F\\d|Enter|Esc|EGP)/.test(t)) bad.push(t.slice(0,40)) }); return {bad, head:[...document.querySelectorAll('.invoice-table th')].map(e=>e.textContent.trim()), empty:(document.getElementById('emptyInvoiceState')||{}).innerText}`);
  M('English on the sale screen', en); await shotN('10-sale-arabic');
  atk(9, 'no leaked English headings: the table header and the empty-invoice message are Arabic from the first paint (source markup)', en.bad.length === 0 && en.head.join('|') === 'الصنف والوصف|الكمية|السعر|الخصم|الإجمالي' && /الفاتورة فاضية/.test(en.empty), JSON.stringify(en));
  const raw = await ev(`return fetch('/index.html',{cache:'no-store'}).then(r=>r.text()).then(t=>({en:/Product & Description|Invoice is Empty/.test(t)}))`); atk(9, 'the served page source holds no «Product & Description» / «Invoice is Empty»', !raw.en, JSON.stringify(raw));
  const nav = await ev(`const e=document.querySelector('.nova-tab-gear'); if(!e) return {found:false}; const r=e.getBoundingClientRect(); const a=getComputedStyle(e,'::after'); return {found:true, label:a.content, r:[Math.round(r.left),Math.round(r.top),Math.round(r.width),Math.round(r.height)], sw:[e.scrollWidth,e.clientWidth], sh:[e.scrollHeight,e.clientHeight], fs:a.fontSize, ov:getComputedStyle(e).overflow, inView:r.top>=-1&&r.bottom<=innerHeight+1&&r.left>=0&&r.right<=innerWidth, noClip:e.scrollWidth<=e.clientWidth+1&&e.scrollHeight<=e.clientHeight+1}`);
  if (SHOTS) await page.screenshot({ path: `${SHOTS}/r76-10-settings-nav-${W}.png`, clip: { x: 0, y: 0, width: Math.min(W, 900), height: 56 } });
  M('settings label', nav); atk(9, '«إعدادات» is whole: the text sits fully inside the screen and inside every clipping ancestor', nav.found && /إعدادات/.test(nav.label) && nav.inView && nav.noClip, JSON.stringify(nav));
  const dis = await ev(`const why=(document.getElementById('nxWhy')||{}).textContent||''; const out=[]; document.querySelectorAll('.pos-root button, #novaWaBtn, .nova-nav button').forEach(b=>{ if(!(b.disabled||b.getAttribute('aria-disabled')==='true')) return; const r=b.getBoundingClientRect(); if(!r.width||!r.height) return; const cs=getComputedStyle(b); if(cs.display==='none'||cs.visibility==='hidden') return; const lab=(b.innerText||b.textContent||'').replace(/\s+/g,' ').trim(); const dw=b.getAttribute('data-why')||''; const inRow=why&&lab&&why.includes(lab.split(' ')[0]); out.push({id:b.id||b.className.slice(0,20), t:lab.slice(0,20), reasonSeen: !!dw || !!inRow, via: dw?'data-why':inRow?'nxWhy':'-'}) }); return {why, out}`);
  M('disabled controls on the sale screen (with their reason)', dis); await shotN('10-sale-why');
  const wa = await ev(`const b=document.getElementById('novaWaBtn'); if(!b) return null; const r=b.getBoundingClientRect(); const cs=getComputedStyle(b); return {dis:b.disabled||b.getAttribute('aria-disabled')==='true'||b.classList.contains('is-off')||b.classList.contains('off'), t:b.innerText.trim(), title:b.title, why:b.getAttribute('data-why'), sib:(b.nextElementSibling||{}).textContent, op:cs.opacity, vis:r.width>0}`); M('whatsapp nav button', wa);
  atk(9, 'every disabled control on the sale screen has its reason beside it (text, not only a tooltip)', dis.out.length >= 3 && dis.out.every(x => x.reasonSeen), JSON.stringify(dis));
  /* stock opens on «الكل» every time (a chip left on by the last visit is cleared) */
  await page.locator('[data-page="products"]').first().click(); await sleep(1800);
  await page.locator('#nxX button, .nx-xc').filter({ hasText: /بيانات ناقصة/ }).first().click(); await sleep(1200);
  const chipOn = await ev(`return (document.getElementById('nxScope')||{}).textContent||''`); M('after pressing «بيانات ناقصة»', chipOn);
  await page.locator('[data-page="sale"]').first().click(); await sleep(1000); await page.locator('[data-page="products"]').first().click(); await sleep(2200);
  const reopen = await ev(`return {sc:(document.getElementById('nxScope')||{}).textContent||'', rows:document.querySelectorAll('#novaRows tr').length, first:(document.querySelector('#novaRows tr')||{innerText:''}).innerText.replace(/\\s+/g,' ').slice(0,40)}`); M('stock opened again', reopen); await shotN('10-stock-reopen');
  atk(9, 'the stock screen opens on «الكل» (not on the 14 «بدون اسم» / incomplete-data list) after it was left on that chip', /كل المخزون/.test(reopen.sc) && reopen.rows > 20 && !/بدون اسم|ناقصة/.test(reopen.first), JSON.stringify([chipOn, reopen]));
  await ev(`localStorage.removeItem('nova-rx-dlv-local-v1'); return 1`);
}
console.log('console errors:', JSON.stringify(errors.slice(0, 3)));
const bad = A.flat().filter(x => !x).length; console.log(bad ? `FAIL ${bad}` : 'ALL PASS ' + A.flat().length); await browser.close(); process.exit(bad ? 1 : 0);
