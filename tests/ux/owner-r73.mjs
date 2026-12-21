// OWNER-R73 (competitor review, member 4 of 4, round 5): real mouse + real keyboard at FB_W x FB_H (1366x768 and 1920x959). One block per item (ONLY=n runs one). Every assert prints what it measured. Preview only; NOT measured here: real supplier/server import, real printing (window.print is stubbed), a live delivery server, comprehensive/old suites (run last, after all screens).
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
const shotN = async n => { if (SHOTS) await page.screenshot({ path: `${SHOTS}/r73-${n}-${W}.png` }); };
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
if (run(1)) { /* ---- 1: archive / restore dialogs: every line and badge readable, nothing moved ---- */
  await ensureStock(); await typeQ(''); await sleep(500);
  await ev(`const C=window.novaCatalogApi; ['6229900370001','6229900370002','6229900370003'].forEach((b,i)=>C.addItem({name:'[اختبار] حوار R73 '+(i+1),barcode:b,price:25,pack:'علبة'})); return 1`); await sleep(7000);
  await menuOpen(); await page.locator('#nxMgArch').click(); await sleep(1000); await shotN('1-archive-list');
  const c0 = await ctr('archive list', 'body', 4.5);
  atk(0, 'the archive list («مؤرشف»): every text line and badge has contrast ≥ 4.5:1', c0.length === 0, JSON.stringify(c0));
  await page.locator('[data-nx-rest]').first().click(); await sleep(1000); await approve('هاني'); await sleep(900); await shotN('1-restore-dialog');
  const geo = () => ev(`const f=document.querySelector('#nxWhy form'); if(!f) return null; const q=s=>f.querySelector(s); const R=e=>{if(!e) return null; const r=e.getBoundingClientRect(); const c=getComputedStyle(e); return {top:Math.round(r.top),left:Math.round(r.left),fs:parseFloat(c.fontSize),color:c.color}}; return {h3:R(q('h3')),p:R(q('p')),label:R(q('label')),input:R(q('input')),pre:[...f.querySelectorAll('[data-nx-pre]')].map(R),ok:R(q('button[type=submit]')),no:R(q('[data-nx-no]')),bg:getComputedStyle(f).backgroundColor}`);
  const g1 = await geo(); M('restore dialog geometry + sizes', g1);
  const c1 = await ctr('restore dialog', '#nxWhy', 4.5);
  atk(0, 'restore dialog: every explanation line, label and reason badge has contrast ≥ 4.5:1', c1.length === 0, JSON.stringify(c1));
  atk(0, 'restore dialog: explanation 15px+ and label / reason badges 14px+ (like the approved dialog texts)', g1 && g1.p.fs >= 15 && g1.label.fs >= 14 && g1.pre.length >= 2 && g1.pre.every(x => x.fs >= 14), JSON.stringify(g1));
  atk(0, 'restore dialog: same order and positions — title, explanation, label, field, reason badges, buttons run top to bottom', g1 && g1.h3.top < g1.p.top && g1.p.top < g1.label.top && g1.label.top < g1.input.top && g1.input.top < g1.pre[0].top && g1.pre[0].top < g1.ok.top && g1.ok.left > g1.no.left - 1000, JSON.stringify(g1));
  await whySubmit('استرجاع R73'); await sleep(1500); await page.keyboard.press('Escape'); await sleep(400); await ev(`const x=document.querySelector('.nx-dx'); if(x) x.click(); return 1`); await sleep(500);
  /* the ARCHIVE dialog (the bulk archive button asks for the same reason card) */
  await menuOpen(); await sleep(400); const has = await ev(`const b=document.getElementById('nxArchTest'); return !!b&&!b.hidden`); M('archive button visible after the restore', has);
  await page.locator('#nxArchTest').click(); await sleep(900); await approve('هاني'); await sleep(900); await shotN('1-archive-dialog');
  const g2 = await geo(); M('archive dialog geometry + sizes', g2);
  const c2 = await ctr('archive dialog', '#nxWhy', 4.5);
  atk(0, 'archive dialog: every explanation line, label and reason badge has contrast ≥ 4.5:1', c2.length === 0 && !!g2, JSON.stringify(c2));
  atk(0, 'archive dialog: explanation 15px+ and label / reason badges 14px+', g2 && g2.p.fs >= 15 && g2.label.fs >= 14 && g2.pre.length >= 1 && g2.pre.every(x => x.fs >= 14), JSON.stringify(g2));
  await whySubmit('أرشفة R73'); await sleep(1200);
}
if (run(2)) { /* ---- 2: restore a test item manually → the bulk archive button counts it and really archives it ---- */
  await ensureStock(); await typeQ(''); await sleep(500);
  const BC = '6229900399101';
  const cnt = () => ev(`const P=window.NOVA_DEMO.products; const a=window.__nxK.archived(); return {active:P.filter(p=>String(p.barcode)==='${BC}').length, arch:a.filter(r=>String(r.barcode)==='${BC}').length, flag:(P.find(p=>String(p.barcode)==='${BC}')||{}).isTest===true}`);
  const rl = async () => { await page.reload(); await sleep(3800); await goStock('هاني'); await sleep(3500); };
  const btn = async () => { await menuOpen(); await sleep(300); const t = await ev(`const b=document.getElementById('nxArchTest'); return b&&!b.hidden?b.innerText.replace(/\\s+/g,' ').trim():null`); return t; };
  await ev(`window.novaCatalogApi.addItem({name:'[اختبار] استرجاع يدوي R73',barcode:'${BC}',price:25,pack:'علبة'}); return 1`); await sleep(7000);
  const a0 = await cnt(); M('new test item auto-archived', a0);
  atk(1, 'a NEW test item is archived immediately by itself (unchanged)', a0.active === 0 && a0.arch === 1, JSON.stringify(a0));
  await menuOpen(); await page.locator('#nxMgArch').click(); await sleep(1000);
  const id = await ev(`const r=window.__nxK.archived().find(r=>String(r.barcode)==='${BC}'); return r?String(r.id):null`);
  await page.locator('[data-nx-rest="' + id + '"]').click(); await sleep(1000); await approve('هاني'); await sleep(900); await whySubmit('استرجاع يدوي R73'); await sleep(1500);
  await page.keyboard.press('Escape'); await sleep(400); await ev(`const x=document.querySelector('.nx-dx'); if(x) x.click(); return 1`); await sleep(500);
  const a1 = await cnt(); M('after the manual restore', a1);
  atk(1, 'the restored item is active and stays normal in the counters (not flagged as a test item)', a1.active === 1 && a1.arch === 0 && a1.flag === false, JSON.stringify(a1));
  const b1 = await btn(); M('bulk archive button after the restore', b1); await shotN('2-button-counts');
  const n1 = b1 ? Number((b1.match(/\((\d+)\)/) || [])[1]) : 0;
  atk(1, 'the «أرشفة أصناف الاختبار» button counts the restored item (≥ 1) — it no longer says 0', n1 >= 1, JSON.stringify(b1));
  await page.locator('#nxArchTest').click(); await sleep(900); await approve('هاني'); await sleep(900);
  const dl = await ev(`const w=document.getElementById('nxWhy'); return w?w.innerText.replace(/\\s+/g,' '):''`); M('confirmation dialog', dl.slice(0, 120));
  atk(1, 'clicking it opens the confirmation with the same number', dl.includes(String(n1)), dl.slice(0, 120));
  await ev(`window.__toasts=[]; new MutationObserver(()=>{const c=document.getElementById('toastContainer'); if(c&&c.innerText.trim()) window.__toasts.push(c.innerText.replace(/\\s+/g,' '));}).observe(document.body,{childList:true,subtree:true,characterData:true}); return 1`);
  await whySubmit('أرشفة بعد الاسترجاع R73'); await sleep(1500);
  const tw = await ev(`return (window.__toasts||[]).join(' || ')`); M('toast', tw);
  const a2 = await cnt(); M('after the archive click', a2);
  atk(1, 'the click really archived it: active 0, archived 1, and the toast says so (not a silent zero)', a2.active === 0 && a2.arch === 1 && /اتأرشف\s*[1-9]/.test(tw), JSON.stringify([a2, tw]));
  const b2 = await btn(); M('button after the archive', b2); await shotN('2-after-archive');
  atk(1, 'the counter updated: the button is gone / zero', b2 === null || /\(0\)/.test(b2), JSON.stringify(b2));
  await rl(); const a3 = await cnt(); const b3 = await btn(); await rl(); const a4 = await cnt(); M('after reload 1 / 2', [a3, a4, b3]);
  atk(1, 'after two reloads it stays archived (once) and nothing comes back', a3.active === 0 && a4.active === 0 && a4.arch === 1 && (b3 === null || /\(0\)/.test(b3)), JSON.stringify([a3, a4, b3]));
}
if (run(3)) { /* ---- 3: label search finds the no-name / 0.00 item and shows its state; «بدون اسم» lists the really incomplete items; «مفيش صنف» only for what does not exist ---- */
  await ensureStock(); await typeQ(''); await sleep(400);
  await ev(`const P=window.NOVA_DEMO.products; P.push({id:'R73-NN',barcode:'6229900390099',name:'',price:0,pack:'علبة',custom:true,nameEn:''},{id:'R73-NC',barcode:'',code:'NN-0001',name:'',price:0,pack:'علبة',custom:true},{id:'R73-CD',barcode:'6229900390077',name:'777 (CORNEFRESH EYE DROPS)',price:12,pack:'علبة',custom:true}); return P.length`);
  const sus = await ev(`const f=window.__nxSuspicious; const P=window.NOVA_DEMO.products.filter(p=>p&&!p.isTest&&!/\\[\\s*(اختبار|تجريبي)/.test(String(p.name||''))); return {n:P.filter(p=>f(p)).length, total:P.length}`); M('items the stock screen calls incomplete (suspicious name)', sus);
  await home(); await menuOpen(); await page.locator('[data-inv-tool="novaItemLimits"]').click(); await sleep(1300); await approve('هاني'); await sleep(1800); await ev(`window.novaTools.open('novaShelfLabels'); return 1`); await sleep(1500);
  await ev(`window.novaShelfLabels.clear(); window.__pf=0; new MutationObserver(m=>m.forEach(x=>x.addedNodes.forEach(n=>{ if(n.tagName==='IFRAME'&&n.getAttribute('aria-hidden')==='true') window.__pf++; }))).observe(document.body,{childList:true}); document.getElementById('novaShelfLabels').scrollIntoView({block:'start'}); return 1`); await sleep(500);
  const S = '#novaShelfLabels .nsl-search-wrap input';
  const type = async q => { await page.locator(S).click(); await page.keyboard.press('Control+A'); await page.keyboard.press('Delete'); await page.keyboard.type(q, { delay: 35 }); await sleep(900); return ev(`const r=document.querySelector('#novaShelfLabels .nsl-results'); return {shown:!!r&&r.style.display!=='none', btns:[...document.querySelectorAll('#novaShelfLabels .nsl-result-btn')].map(b=>b.innerText.replace(/\\s+/g,' ').trim()), empty:(document.querySelector('#novaShelfLabels .nsl-empty')||{}).innerText||''}`); };
  const bc = await type('6229900390099'); M('search the no-name item by barcode', bc); await shotN('3-search-noname');
  atk(2, 'the existing no-name 0.00 item IS found by its barcode and shows its state: «من غير اسم» and «سعر 0.00»', bc.btns.length >= 1 && /من غير اسم/.test(bc.btns[0]) && /سعر 0.00/.test(bc.btns[0]), JSON.stringify(bc));
  const cd = await type('NN-0001'); M('search the no-name item by its code (no barcode)', cd);
  atk(2, 'an item with no barcode is found by its code and shows «من غير اسم» + «سعر 0.00»', cd.btns.length >= 1 && /من غير اسم/.test(cd.btns[0]) && /سعر 0.00/.test(cd.btns[0]), JSON.stringify(cd));
  const un = await type('(من غير اسم)'); M('search with the label text «(من غير اسم)»', un);
  atk(2, 'typing the label text the screen itself shows «(من غير اسم)» lists the no-name items (never «مفيش صنف»)', un.btns.length >= 2 && !/ما لقيناش/.test(un.empty), JSON.stringify(un));
  const nn = await type('بدون اسم'); M('search «بدون اسم»', nn); await shotN('3-search-bedoon-esm');
  atk(2, '«بدون اسم» returns the really-incomplete items (same rule as the stock screen: includes the no-name items AND the code-only names)', nn.btns.length >= Math.min(sus.n, 40) && nn.btns.some(x => /6229900390099/.test(x)) && nn.btns.some(x => /777/.test(x)), JSON.stringify([nn.btns.length, sus.n, nn.btns.slice(0, 4)]));
  const nd = await type('ناقص بيانات'); M('search «ناقص بيانات»', nd.btns.length);
  atk(2, '«ناقص بيانات» (the stock screen\'s own word) returns the same items', nd.btns.length === nn.btns.length && nd.btns.length > 0, JSON.stringify([nd.btns.length, nn.btns.length]));
  const cr = await type('777'); M('search «777»', cr);
  atk(2, 'a code-like name («777 (CORNEFRESH…)») is found and marked «بدون اسم واضح»', cr.btns.some(x => /777/.test(x) && /بدون اسم واضح/.test(x)), JSON.stringify(cr));
  const by = await type('بانادول'); atk(2, 'an ordinary name search still works', by.btns.length >= 1 && by.btns.every(x => !/من غير اسم/.test(x) || true) && /بانادول/.test(by.btns[0]), JSON.stringify(by.btns.slice(0, 2)));
  const none = await type('زززلاشيء999'); M('non-existing name', none); await shotN('3-nonexistent');
  atk(2, 'a name that really does not exist gives the explicit «ما لقيناش صنف» message', /ما لقيناش صنف/.test(none.empty) && none.btns.length === 0, JSON.stringify(none));
  /* the print warning before printing */
  await type('6229900390099'); await page.locator('#novaShelfLabels .nsl-result-btn').first().click(); await sleep(500);
  await ev(`const f=[...document.querySelectorAll('#novaShelfLabels .btn-primary')].find(b=>/إضافة للقائمة/.test(b.textContent)); f.click(); return 1`); await sleep(1000);
  const w1 = await ev(`return {warn:(document.getElementById('nslWarn')||{}).innerText||'', title:(document.querySelector('#novaShelfLabels .nsl-status')||{}).innerText||''}`); M('warning in the queue', w1);
  atk(2, 'the no-name item reaches the queue with the print warning visible', /ناقص/.test(w1.warn), JSON.stringify(w1));
  await page.locator('#novaShelfLabels .nsl-actions .btn-primary').click(); await sleep(900);
  const cf = await ev(`const c=document.getElementById('nslConfirm'); return c?{t:c.innerText.replace(/\\s+/g,' ').slice(0,200), btns:[...c.querySelectorAll('button')].map(b=>b.innerText), frames:window.__pf}:null`); M('confirmation before printing', cf); await shotN('3-confirm');
  atk(2, 'printing it asks ONE explicit confirmation first and nothing is printed before it', cf && /اطبع برضه/.test(cf.btns.join('|')) && cf.frames === 0, JSON.stringify(cf));
  await page.locator('#nslConfirmNo').click(); await sleep(400);
  await ev(`window.novaShelfLabels.clear(); const P=window.NOVA_DEMO.products; ['R73-NN','R73-NC','R73-CD'].forEach(id=>{const i=P.findIndex(p=>p.id===id); if(i>=0)P.splice(i,1);}); return 1`);
}
if (run(4)) { /* ---- 4: the approval follows the device to a new tab (same shift) and ends at expiry / shift close / lock ---- */
  await ensureStock(); await typeQ(''); await sleep(400);
  const where = await ev(`return {local:(localStorage.getItem('nx-scope-ap')||'').includes('products'), session:(sessionStorage.getItem('nx-scope-ap')||'').includes('products'), ok:window.__nxK.scOk('products')}`); M('approval storage in tab 1', where);
  atk(3, 'the stock approval is held for the DEVICE (shared storage), not for one tab', where.ok && where.local && !where.session, JSON.stringify(where));
  const newTab = async () => { const p = await ctx.newPage(); await p.route('**/emergency/stock.json', r => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(snap) })); await p.goto(BASE + 'index.html#sale'); await p.waitForFunction(() => window.novaCatalog && window.novaCatalog.source === 'STOCK LIVE' && window.novaPay, null, { timeout: 30000 }); await p.waitForTimeout(2500); await p.locator('[data-page="products"]').first().click(); await p.waitForTimeout(1800); return p; };
  const st = p => p.evaluate(() => ({ asks: !!document.querySelector('#novaSaUser'), stockOpen: !!document.querySelector('#novaFilter') && document.querySelector('#novaFilter').getClientRects().length > 0, ok: window.__nxK.scOk('products') }));
  const t2 = await newTab(); const s2 = await st(t2); M('new tab (same device, same shift)', s2); if (SHOTS) await t2.screenshot({ path: `${SHOTS}/r73-4-newtab-${W}.png` });
  atk(3, 'a NEW tab opens the protected stock screen without asking for approval again', !s2.asks && s2.stockOpen && s2.ok, JSON.stringify(s2));
  /* lock in the new tab reaches the first tab */
  await t2.getByRole('button', { name: 'قفل', exact: true }).first().click(); await t2.waitForTimeout(1500); await sleep(800);
  const l1 = await ev(`return window.__nxK.scOk('products')`); const l2 = await t2.evaluate(() => window.__nxK.scOk('products')); M('after «قفل» in tab 2 — tab 1 / tab 2', [l1, l2]);
  atk(3, '«قفل» in one tab ends the approval in the other tab too', l1 === false && l2 === false, JSON.stringify([l1, l2]));
  await t2.close();
  /* approve again, then shift close ends it for a brand-new tab */
  await sleep(600); if (await page.locator('#novaSaUser').isVisible().catch(() => false)) { await page.locator('#novaSaUser').fill('هاني'); await page.getByRole('button', { name: 'موافقة' }).first().click(); } else await goStock('هاني'); await sleep(1800);
  const okAgain = await ev(`return window.__nxK.scOk('products')`); M('approved again in tab 1', okAgain);
  await ev(`const s=JSON.parse(localStorage.getItem('nova-rx-shift-v1')||'{}'); const cl=JSON.parse(localStorage.getItem('nova-rx-shift-closings-v1')||'[]'); cl.push({at:Date.now()+1000, closedAt:Date.now()+1000, by:'R73 test'}); localStorage.setItem('nova-rx-shift-closings-v1', JSON.stringify(cl)); return s.openedAt||null`);
  const t3 = await newTab(); const s3 = await st(t3); M('new tab after the SHIFT CLOSED', s3); if (SHOTS) await t3.screenshot({ path: `${SHOTS}/r73-4-shiftclosed-${W}.png` });
  atk(3, 'after the shift closes, a new tab asks for approval again', s3.asks && !s3.ok && !s3.stockOpen, JSON.stringify(s3)); await t3.close();
  /* undo the fake closing, approve, then expire the approval */
  await ev(`const cl=JSON.parse(localStorage.getItem('nova-rx-shift-closings-v1')||'[]'); cl.pop(); localStorage.setItem('nova-rx-shift-closings-v1', JSON.stringify(cl)); return cl.length`);
  await page.reload(); await sleep(3800); await goStock('هاني'); await sleep(1500);
  const ok3 = await ev(`return window.__nxK.scOk('products')`); M('approved again before the expiry test', ok3);
  await ev(`const o=JSON.parse(localStorage.getItem('nx-scope-ap')||'{}'); Object.keys(o).forEach(k=>o[k].exp=Date.now()-1000); localStorage.setItem('nx-scope-ap', JSON.stringify(o)); return 1`);
  const t4 = await newTab(); const s4 = await st(t4); M('new tab after the approval EXPIRED', s4);
  atk(3, 'after the approval expires, a new tab asks for approval again', s4.asks && !s4.ok, JSON.stringify(s4)); await t4.close();
  await ev(`localStorage.removeItem('nx-scope-ap'); return 1`);
}
if (run(5)) { /* ---- 5: sale screen: offers / points face (cash + named customer) and substitutes with known stock first ---- */
  await ev(`localStorage.setItem('nova-rx-offers-v1', JSON.stringify({offers:[{id:'o-r73',type:'pct',pct:10,active:true,name:'خصم المسكنات',items:[],categories:['مسكنات'],from:'',to:'2027-01-31'}],coupons:[]})); return 1`);
  await page.locator('[data-page="sale"]').first().click(); await sleep(1500);
  const face = () => ev(`const h=document.getElementById('nxHome'); if(!h||h.hidden) return null; const r=h.getBoundingClientRect(); return {text:h.innerText.replace(/\\s+/g,' ').trim(), spans:[...h.querySelectorAll('.nx-hm')].map(s=>[s.innerText.replace(/\\s+/g,' ').trim().slice(0,70), parseFloat(getComputedStyle(s).fontSize)]), rect:[Math.round(r.left),Math.round(r.top),Math.round(r.width),Math.round(r.height)]}`);
  const f1 = await face(); M('sale screen face — cash customer', f1); await shotN('5-sale-cash');
  const c1 = await ctr('cash face', '#nxHome', 4.5);
  atk(4, 'cash customer: the running offer is shown with its NAME and CONDITION', f1 && /خصم المسكنات/.test(f1.text) && /خصم 10%/.test(f1.text) && /مسكنات/.test(f1.text) && /2027-01-31|لحد/.test(f1.text), JSON.stringify(f1));
  atk(4, 'cash customer: not a dead end — it says what they would earn if registered (1 point per 10 EGP, 1 point = 1 EGP off)', f1 && /عميل نقدي/.test(f1.text) && /نقطة/.test(f1.text) && /10 ج\.م/.test(f1.text), JSON.stringify(f1));
  atk(4, 'cash face: readable — every line 15px and contrast ≥ 4.5:1, inside the screen', f1 && f1.spans.every(x => x[1] >= 15) && c1.length === 0 && f1.rect[0] >= 0 && f1.rect[0] + f1.rect[2] <= W, JSON.stringify([f1 && f1.spans, c1, f1 && f1.rect]));
  /* no offers: not a dead end */
  await ev(`localStorage.setItem('nova-rx-offers-v1', JSON.stringify({offers:[],coupons:[]})); return 1`); await page.locator('[data-page="products"]').first().click(); await sleep(600); await page.locator('[data-page="sale"]').first().click(); await sleep(1500);
  const f3 = await face(); M('sale screen face — no offers', f3);
  atk(4, 'no running offer: the face says so AND where offers are added (settings), never a bare dead end', f3 && /مفيش عروض شغّالة/.test(f3.text) && /الإعدادات/.test(f3.text), JSON.stringify(f3));
  /* substitutes */
  await page.locator('#mainSearchInput').click(); await page.keyboard.type('بانادول', { delay: 30 }); await sleep(1500);
  await page.locator('#suggestionsBox .nx-ra[data-ra=subs]').first().click(); await sleep(2200); await ev(`const b=document.getElementById('suggestionsBox'); const h=b.querySelector('.nx-gh-sub'); if(h) b.scrollTop=h.offsetTop-4; return 1`); await sleep(500); await shotN('5-substitutes');
  const sub = await ev(`const b=document.getElementById('suggestionsBox'); const rows=[...b.querySelectorAll('.suggestion-item')]; const from=[...b.children].findIndex(c=>c.classList.contains('nx-gh-sub')); return {head:(b.querySelector('.nx-gh-sub')||{}).innerText||null, subFrom:[...b.children].filter(c=>c.classList.contains('suggestion-item')||c.classList.contains('nx-gh-sub')).findIndex(c=>c.classList.contains('nx-gh-sub')), rows:rows.map(r=>[r.getAttribute('data-nx-st'), r.innerText.replace(/\\s+/g,' ').slice(0,40), !!r.querySelector('.nx-pill.unk'), !!r.querySelector('.nx-pill.ok')]), nodata:[...b.querySelectorAll('.nx-nodata')].map(n=>n.innerText.slice(0,80))}`); M('substitutes list', sub);
  const subRows = sub.rows.slice(sub.rows.findIndex(r => r[2] || r[3]) >= 0 ? 0 : 0);
  const sr = sub.rows.slice(Math.max(0, sub.subFrom)), idxKnown = sr.map((r, i) => r[0] === 'known' ? i : -1).filter(i => i >= 0), idxUnk = sr.map((r, i) => r[0] === 'unk' ? i : -1).filter(i => i >= 0);
  M('substitute rows only', sr.map(r => r.join('|')));
  atk(4, 'substitutes: every unconfirmed-stock alternative is clearly marked «مخزون غير مؤكد — البيع مش متوقف»', sub.subFrom >= 0 && sub.rows.slice(sub.subFrom).filter(r => r[0] === 'unk').length >= 1 && sub.rows.slice(sub.subFrom).filter(r => r[0] === 'unk').every(r => r[2]), JSON.stringify(sub));
  atk(4, 'substitutes: known-stock alternatives come BEFORE the unconfirmed ones', idxKnown.length === 0 || idxUnk.length === 0 || Math.max(...idxKnown) < Math.min(...idxUnk), JSON.stringify([idxKnown, idxUnk]));
  await page.keyboard.press('Control+A'); await page.keyboard.press('Delete'); await page.keyboard.press('Escape'); await sleep(600);
  /* named customer */
  await ev(`localStorage.setItem('nova-rx-offers-v1', JSON.stringify({offers:[{id:'o-r73',type:'bxgy',buy:2,get:1,active:true,name:'اشتري 2 وخد 1',items:[],categories:[],from:'',to:''}],coupons:[]})); return 1`);
  const cu = await ev(`const c={id:'R73-C1',name:'منى فتحي',phone:'01012345678',tier:'جديد',points:0,visits:0,pastInvoices:[]}; window.novaCustomerPicker.attach(c); return {name:c.name,id:c.id}`); M('attached customer', cu);
  await page.locator('#mainSearchInput').click(); await page.keyboard.press('Control+A'); await page.keyboard.press('Delete'); await page.keyboard.press('Escape'); await sleep(1800); const f2 = await face(); M('sale screen face — named customer', f2); await shotN('5-sale-named');
  const c2 = await ctr('named face', '#nxHome', 4.5);
  atk(4, 'named customer: points balance AND what a point is worth / how they are earned', f2 && cu && /نقاط/.test(f2.text) && /\d+\s*نقطة\s*=\s*\d+\s*ج\.م/.test(f2.text) && /كل 10 ج\.م/.test(f2.text), JSON.stringify([cu, f2]));
  atk(4, 'named face: still shows the running offer, readable (15px, contrast ≥ 4.5:1)', f2 && /اشتري 2 وخد 1/.test(f2.text) && f2.spans.every(x => x[1] >= 15) && c2.length === 0, JSON.stringify([f2 && f2.spans, c2]));
}
if (run(6)) { /* ---- 6: orders / receiving: no dominant dead space at wide screens, every purchase price with its currency, 1366 intact ---- */
  await ensureStock(); await typeQ('');
  await ev(`const P=window.NOVA_DEMO.products.filter(p=>p&&typeof window.novaStockNow==='function'&&isFinite(Number(window.novaStockNow(p)))&&Number(window.novaStockNow(p))>0).slice(0,6); P.forEach(p=>{ window.novaItemLimits.set(window.novaStock.keyOf(p),{min:5000,max:6000}); }); return P.length`);
  await routePur(); await ev(`try{window.novaPurShell.open('#needs')}catch(e){} return 1`); await sleep(4000);
  const fp = purFrame(); await shotN('6-needs');
  const geo = (f, sel) => f.evaluate(s => { const e = document.querySelector(s); if (!e) return null; const r = e.getBoundingClientRect(); return { left: Math.round(r.left), right: Math.round(innerWidth - r.right), width: Math.round(r.width), vw: innerWidth, maxw: getComputedStyle(e).maxWidth }; }, sel);
  const n = await geo(fp, '#panelNeeds'); M('needs panel', n);
  const wide = W >= 1600;
  atk(5, wide ? 'orders (طلب) at wide screens: content in the centered 1200px band — no dead strips on both sides' : 'orders (طلب) at 1366: unchanged — full width, no max-width rule', n && (wide ? (n.width <= 1201 && Math.abs(n.left - n.right) <= 2 && n.left >= 300) : (n.maxw === 'none' && n.width >= n.vw - 40)), JSON.stringify(n));
  const pr = await fp.evaluate(() => [...document.querySelectorAll('#rows tr')].filter(r => r.querySelector('.col-price')).map(r => r.querySelector('.col-price').innerText.trim()));
  M('shortage purchase prices', pr);
  atk(5, 'every shortage purchase price shows its currency («ج.م»), unknown cost says so in words', pr.length >= 4 && pr.every(x => /ج\.م$/.test(x) || /تكلفة غير معروفة/.test(x)) && pr.some(x => /^\d[\d,]*\.\d\d ج\.م$/.test(x)), JSON.stringify(pr));
  const ph = await fp.evaluate(() => [...document.querySelectorAll('#rows .col-meta')].map(c => c.innerText.replace(/\s+/g, ' ').trim()).filter(x => /\d\s*ج/.test(x)));
  atk(5, 'the compact (phone) price line also says «ج.م»', ph.length >= 1 && ph.every(x => /ج\.م/.test(x)), JSON.stringify(ph));
  const sup = await fp.evaluate(() => ({ inline: (document.getElementById('inlineSupplierText') || {}).textContent, btns: [...document.querySelectorAll('#rows .needs-sup-btn')].map(b => b.textContent.trim()) }));
  M('supplier names (orders)', sup);
  atk(5, 'supplier / source names in orders have proper spaces (no glued pair)', !/أوميتفارما|فارماأوفرسيز|أوميتفارما/.test(JSON.stringify(sup)) && /أوميت \+ فارما/.test(sup.inline || ''), JSON.stringify(sup));
  await fp.evaluate(() => document.getElementById('tabReceive').click()); await sleep(3500); await shotN('6-receiving');
  const rg = await geo(fp, '#panelReceive'), rf = await geo(fp, '#receiveFrame, .receive-frame'); M('receiving panel / frame', [rg, rf]);
  atk(5, wide ? 'receiving at wide screens: the same centered 1200px band' : 'receiving at 1366: unchanged', rg && (wide ? (rg.width <= 1201 && Math.abs(rg.left - rg.right) <= 2) : (rg.maxw === 'none' && rg.width >= rg.vw - 40)), JSON.stringify([rg, rf]));
  const rcv = page.frames().find(f => /embed=receiving/.test(f.url()));
  const names = await rcv.evaluate(() => { const i = document.querySelector('#rcvSearch, input[placeholder*="امسح"]'); return i ? 1 : 0; });
  await rcv.locator('#rcvSearch, input[placeholder*="امسح"]').first().click(); await page.keyboard.type('كورن', { delay: 40 }); await sleep(1500); await shotN('6-receiving-search');
  const rn = await rcv.evaluate(() => [...document.querySelectorAll('body *')].filter(e => { const r = e.getBoundingClientRect(); return !e.children.length && r.width > 0 && /CORNETEARS|لونا كورن|^\d[\d,]*\.\d\d(\s*ج\.م)?$/.test(e.textContent.trim()); }).map(e => e.textContent.trim()).slice(0, 8));
  M('receiving search names + prices', rn);
  atk(5, 'receiving: item names keep their spaces and every price in the dropdown has «ج.م»', rn.length >= 2 && rn.filter(x => /^\d[\d,]*\.\d\d/.test(x)).length >= 1 && rn.filter(x => /^\d[\d,]*\.\d\d/.test(x)).every(x => /ج\.م/.test(x)) && rn.every(x => !/[\u0600-\u06FF]{2}[A-Z]{3,}/.test(x)), JSON.stringify(rn));
  await ev(`try{window.novaPurShell.close()}catch(e){} return 1`); await sleep(500);
}
if (run(7)) { /* ---- (أ) bulk assign: no cap — all at once, explicit confirmation first, summary after ---- */
  await ensureStock(); await typeQ(''); await sleep(500);
  const total = await ev(`return window.NOVA_DEMO.products.filter(p=>p&&!p.isTest&&!(p.category||'').trim()).length`); M('uncategorised items', total);
  await menuOpen(); await sleep(300);
  const opened = await ev(`const b=[...document.querySelectorAll('[data-inv-tool],button')].find(x=>/تصنيف جماعي/.test(x.textContent)); if(!b) return null; b.click(); return b.textContent.trim()`); M('opened bulk tool via', opened); await sleep(1200);
  await approve('هاني'); await sleep(1500);
  if (!(await page.locator('#nxcs').isVisible().catch(() => false))) { await ev(`const b=[...document.querySelectorAll('[data-inv-tool],button')].find(x=>/تصنيف جماعي/.test(x.textContent)); if(b) b.click(); return 1`); await sleep(1500); }
  await shotN('7-bulk-open');
  await page.locator('#nxcall').check(); await sleep(500);
  await page.locator('#nxccat').fill('تصنيف R73'); await sleep(400);
  const g = await ev(`return {go:document.getElementById('nxcgo').innerText, dis:document.getElementById('nxcgo').disabled, all:document.getElementById('nxcalll').innerText, note:(document.getElementById('nxcn')||{}).innerText}`); M('gate', g); await shotN('7-bulk-all-selected');
  const nSel = Number((g.go.match(/\(([\d,٫]+)\)/) || [])[1].replace(/,/g, ''));
  atk(6, 'no 300-item cap: «كل النتائج» selects ALL the uncategorised items and the apply button is enabled', !g.dis && nSel >= Math.min(total, 400) && nSel === total, JSON.stringify([g, total]));
  const t0 = Date.now(); await page.locator('#nxcgo').click(); await sleep(1000); await approve('هاني'); await sleep(800);
  const dl = await ev(`const w=document.getElementById('nxWhy'); return w?w.innerText.replace(/\\s+/g,' '):''`); M('confirmation BEFORE running', dl.slice(0, 220)); await shotN('7-bulk-confirm');
  const nowCat = await ev(`return window.NOVA_DEMO.products.filter(p=>p&&(p.category||'')==='تصنيف R73').length`);
  atk(6, 'the confirmation states the exact count and the new category BEFORE anything runs (nothing changed yet)', dl.includes(String(nSel).replace(/\B(?=(\d{3})+(?!\d))/g, ',')) || dl.includes(String(nSel)), JSON.stringify([dl.slice(0, 160), nSel, nowCat]));
  atk(6, 'nothing has been applied while the confirmation is open', nowCat === 0, JSON.stringify(nowCat));
  await whySubmit('تصنيف R73'); 
  await page.waitForFunction(() => { const s = document.getElementById('nxcsum'); return s && !s.hidden && /الملخص/.test(s.textContent); }, null, { timeout: 120000 }).catch(() => {});
  const secs = Math.round((Date.now() - t0) / 1000);
  const sm = await ev(`const s=document.getElementById('nxcsum'); return s?s.innerText.replace(/\\s+/g,' '):''`); M('summary (after ' + secs + ' s)', sm); await shotN('7-bulk-summary');
  const done = await ev(`return window.NOVA_DEMO.products.filter(p=>p&&(p.category||'')==='تصنيف R73').length`);
  const mm = sm.match(/اتعيّن\s*([\d,]+)\s*من\s*([\d,]+).*فشل\s*([\d,]+)/); const asg = mm ? +mm[1].replace(/,/g, '') : -1, of = mm ? +mm[2].replace(/,/g, '') : -1, bad = mm ? +mm[3].replace(/,/g, '') : -1;
  M('assigned / of / failed / really categorised', [asg, of, bad, done]);
  atk(6, 'a summary appears after the run: how many were assigned, how many failed, and why (reasons listed when something failed)', mm && of === nSel && asg + bad + 0 <= of && (bad === 0 || /السبب/.test(sm)), JSON.stringify([sm, nSel]));
  atk(6, 'the summary matches reality: assigned = items that really carry the new category', asg === done && asg > 0, JSON.stringify([asg, done]));
  atk(6, 'all selected items were handled in one go (assigned + failed = all, no 300 batches left over)', asg + bad === of, JSON.stringify([asg, bad, of]));
  await ev(`window.novaCatalogApi && 0; return 1`);
}
console.log('console errors:', JSON.stringify(errors.slice(0, 3)));
const bad = A.flat().filter(x => !x).length; console.log(bad ? `FAIL ${bad}` : 'ALL PASS ' + A.flat().length); await browser.close(); process.exit(bad ? 1 : 0);
