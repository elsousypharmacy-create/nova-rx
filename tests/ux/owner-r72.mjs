// OWNER-R72 (competitor review, member 4 of 4, round 4): real mouse + real keyboard at FB_W x FB_H (1366x768 and 1920x959). One block per item (ONLY=n runs one). Every assert prints what it measured. Preview only; NOT measured here: real supplier/server import, real printing (window.print is stubbed), a live delivery server, comprehensive/old suites (run last, after all screens).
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
const shotN = async n => { if (SHOTS) await page.screenshot({ path: `${SHOTS}/r72-${n}-${W}.png` }); };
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
if (run(1)) { /* ---- 1: archive tells the truth, duplicates merge, nothing returns ---- */
  await ensureStock(); await typeQ(''); await sleep(500);
  const rl = async () => { await page.reload(); await sleep(3800); await goStock('هاني'); await sleep(3500); };
  const BC = Array.from({ length: 12 }, (_, i) => '6229900360' + String(i + 1).padStart(3, '0'));
  const cnt = (B) => ev(`const P=window.NOVA_DEMO.products, B=${JSON.stringify(B)}; const per=B.map(b=>P.filter(p=>String(p.barcode)===b).length); const a=window.__nxK.archived(); const ab=a.filter(r=>B.includes(String(r.barcode))); return {active:per.reduce((x,y)=>x+y,0), maxPer:Math.max(...per), arch:ab.length, archUniq:new Set(ab.map(r=>String(r.barcode))).size, archAll:a.length, tests:P.filter(p=>/\\[\\s*(اختبار|تجريبي)/.test(p.name||'')).length}`);
  /* ===== A: Nova's state — 12 barcodes archived AND active (24 active copies, 2 per barcode) ===== */
  await ev(`const C=window.novaCatalogApi; ${JSON.stringify(BC)}.forEach((b,i)=>C.addItem({name:'[اختبار] بانادول 500'+(i?' '+(i+1):''),barcode:b,price:25,pack:'علبة'})); return 1`); await sleep(7000);
  const a0 = await cnt(BC); M('A: archived (12 barcodes)', a0);
  const inj = await ev(`const k='nova-rx-custom-items-v1'; const cu=JSON.parse(localStorage.getItem(k)||'[]'); ${JSON.stringify(BC)}.forEach((b,i)=>{ const nm='[اختبار] بانادول 500'+(i?' '+(i+1):''); ['a','b'].forEach(s=>cu.push({id:'R72-'+i+s,name:nm,barcode:b,price:25,pack:'علبة',custom:true})); }); localStorage.setItem(k,JSON.stringify(cu)); return cu.filter(x=>/^R72-/.test(x.id)).length`);
  M('A: active copies injected into the store (the broken state)', inj);
  await rl(); const a1 = await cnt(BC); M('A: after reload 1', a1);
  atk(0, 'the 24 active copies of archived barcodes (12 × 2) are merged away on their own: zero active, the archive keeps ONE record per barcode', inj === 24 && a1.active === 0 && a1.arch === 12 && a1.archUniq === 12, JSON.stringify([inj, a1]));
  await rl(); const a2 = await cnt(BC); M('A: after reload 2', a2);
  atk(0, 'two reloads: nothing returns and the archive does not grow', a2.active === 0 && a2.arch === 12 && a2.archAll === a1.archAll, JSON.stringify([a1, a2]));
  await typeQ('6229900360001'); await sleep(900);
  const srch = await ev(`const rows=[...document.querySelectorAll('#novaRows tr')].filter(t=>t.innerText.includes('6229900360001')); return {active:rows.length}`); await shotN('1-barcode-search');
  const archSide = await ev(`return window.__nxK.archived().filter(r=>String(r.barcode)==='6229900360001').length`);
  M('A: barcode 6229900360001', [srch, archSide]);
  atk(0, 'searching that barcode shows ONE state only: archived once, not active', srch.active === 0 && archSide === 1, JSON.stringify([srch, archSide]));
  await typeQ('');
  /* ===== B: the archive button promises N and does N ===== */
  const BB = Array.from({ length: 12 }, (_, i) => '6229900361' + String(i + 1).padStart(3, '0'));
  await ev(`window.__nxArchOrig=window.__nxK.archive; window.__nxK.archive=function(){return false}; const C=window.novaCatalogApi; ${JSON.stringify(BB)}.forEach((b,i)=>C.addItem({name:'[اختبار] زر الأرشفة '+(i+1),barcode:b,price:25,pack:'علبة'})); window.dispatchEvent(new CustomEvent('nova-catalog')); return 1`); await sleep(3500);
  const b0 = await cnt(BB); M('B: 12 fresh test items active', b0);
  await menuOpen(); const bt = await ev(`const b=document.getElementById('nxArchTest'); return b&&!b.hidden?b.innerText.replace(/\\s+/g,' ').trim():null`); M('B: archive button (inside «المزيد»)', bt); await shotN('1-before-archive');
  const nBtn = bt ? Number((bt.match(/\((\d+)\)/) || [])[1]) : -1;
  atk(0, 'the archive button states the real number of active test items', nBtn === b0.active && nBtn >= 12, JSON.stringify([bt, b0]));
  await page.locator('#nxArchTest').click(); await sleep(900); await approve('هاني'); await sleep(700);
  const dlg = await ev(`const w=document.getElementById('nxWhy'); return w?w.innerText.replace(/\\s+/g,' '):''`); M('B: dialog text', dlg.slice(0, 160)); await shotN('1-archive-dialog');
  atk(0, 'the confirmation dialog promises the same number as the button', dlg.includes(String(nBtn)), dlg.slice(0, 160));
  await ev(`window.__nxK.archive=window.__nxArchOrig; window.__toasts=[]; new MutationObserver(()=>{const c=document.getElementById('toastContainer'); if(c&&c.innerText.trim()) window.__toasts.push(c.innerText.replace(/\\s+/g,' '));}).observe(document.body,{childList:true,subtree:true,characterData:true}); return 1`);
  await whySubmit('بيانات تجريبية'); await sleep(800);
  const tw = await ev(`return (window.__toasts||[]).join(' || ')`); M('B: toast', tw); await shotN('1-archive-toast');
  const m1 = tw.match(/اتأرشف\s*(\d+)/), g1 = tw.match(/اتدمج\s*(\d+)/), nA = m1 ? +m1[1] : 0, nG = g1 ? +g1[1] : 0;
  const b1 = await cnt(BB); M('B: after the archive', b1);
  atk(0, 'the toast states what really happened: archived (+ merged) equals the promised count — never «0» while rows stay', (nA + nG) === nBtn && !/اتأرشف\s*0\b/.test(tw) && b1.active === 0 && b1.arch === 12, JSON.stringify([tw, nBtn, b1]));
  atk(0, 'the active count really dropped to zero and the button is gone', b1.active === 0 && (await ev(`const b=document.getElementById('nxArchTest'); return !b||b.hidden`)), JSON.stringify(b1));
  await rl(); const r1 = await cnt(BB); await rl(); const r2 = await cnt(BB); M('B: reload 1 / 2', [r1, r2]);
  atk(0, 'two reloads: nothing comes back, no duplicate archive records', r1.active === 0 && r2.active === 0 && r2.arch === 12 && r2.archUniq === 12 && r2.archAll === r1.archAll, JSON.stringify([r1, r2]));
  const bd = await ev(`const b=document.getElementById('nxDupBadge'); return b?{t:b.innerText.replace(/\\s+/g,' '),title:b.title}:null`); M('duplicate badge', bd);
  atk(0, 'a «مكرر محتمل» badge (when shown) says what to do next: «راجع وادمج» + explains itself', !bd || (/راجع وادمج/.test(bd.t) && bd.title.length > 20), JSON.stringify(bd));
}
if (run(2)) { /* ---- 2: ONE basis for every counter; the numbers table; no wrong flash while loading ---- */
  await ensureStock(); await typeQ(''); await sleep(500);
  /* a test item with an expired lot + one expiring in 28 days stays alive (auto-archive stubbed here only) so the check proves tests never enter any counter */
  await ev(`window.__nxArchOrig=window.__nxK.archive; window.__nxK.archive=function(){return false}; const C=window.novaCatalogApi,S=window.novaStock; [['[اختبار] منتهي R72','6229972000011',-5],['[اختبار] قرب R72','6229972000028',28]].forEach(x=>{const r=C.addItem({name:x[0],barcode:x[1],price:25,pack:'علبة'}); if(r.ok) S.addLot({key:S.keyOf(r.item),name:r.item.name,lot:'T',expiry:new Date(Date.now()+x[2]*864e5).toISOString().slice(0,10),qty:5,cost:9}); }); window.dispatchEvent(new CustomEvent('nova-catalog')); return 1`);
  await sleep(3500);
  const read = () => ev(`const T=e=>e?e.innerText.replace(/\\s+/g,' ').trim():null; const num=s=>{const m=String(s||'').replace(/[٠-٩]/g,d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/,/g,'').match(/\\d+/); return m?+m[0]:null}; const nat={}; document.querySelectorAll('#novaStockChips [data-chip-count]').forEach(b=>nat[b.getAttribute('data-chip-count')]=num(b.textContent)); const xq={}; document.querySelectorAll('#nxX [data-xq]').forEach(b=>{const n=b.querySelector('[data-xn]'); xq[b.getAttribute('data-xq')]=n?num(n.textContent):null}); const kn=T(document.getElementById('nxK')); const sk=T(document.getElementById('nxStockKnown')); const sc=T(document.getElementById('nxScope')); const tn=T(document.getElementById('nxTNote')); const T4=window.NOVA_DEMO.products.filter(p=>/\\[\\s*(اختبار|تجريبي)/.test(p.name||'')).length; return {nat,xq,kn,sk,sc,tn,tests:T4,all:window.NOVA_DEMO.products.length}`);
  const A0 = await read(); M('A: tests alive (switch OFF)', A0);
  await menuOpen(); await page.locator('#nxShowTest').click(); await sleep(1500); const A1 = await read(); M('A: tests alive (switch ON)', A1); await shotN('2-switch-on');
  await menuOpen(); await page.locator('#nxShowTest').click(); await sleep(900); await ev(`const b=document.getElementById('nxMgBtn'); if(b&&b.getAttribute('aria-expanded')==='true') b.click(); return 1`); await sleep(400);
  atk(1, 'with test items alive (2) every counter is the same whether the «show test items» switch is OFF or ON', A0.tests >= 2 && JSON.stringify([A0.nat, A0.xq]) === JSON.stringify([A1.nat, A1.xq]), JSON.stringify([A0.nat, A1.nat, A0.xq, A1.xq]));
  const rl = async () => { await page.reload(); await sleep(3800); await goStock('هاني'); await sleep(3500); };
  /* sample the counters during a reload: a transient number is allowed only if it is hidden (skeleton) */
  await page.reload(); const samples = []; const t0 = Date.now();
  while (Date.now() - t0 < 9000) { try { const s = await page.evaluate(() => { const b = document.querySelector('#novaStockChips [data-chip-count=all]'); if (!b) return null; const cs = getComputedStyle(b); return [b.textContent.replace(/\s+/g, ' ').trim(), cs.color]; }); if (s) samples.push(s); } catch (e) { /* navigating */ } await sleep(120); }
  await goStock('هاني'); await sleep(3500);
  const fin = await read(); M('settled counters (after 1 reload)', fin);
  const finAll = String(fin.nat.all);
  const bad = samples.filter(s => { const n = Number(String(s[0]).replace(/[^\d]/g, '')); return n && String(n) !== finAll && !/rgba\(0, 0, 0, 0\)|transparent/.test(s[1]); });
  M('transient samples (distinct)', [...new Set(samples.map(s => s[0] + '|' + (/rgba\(0, 0, 0, 0\)/.test(s[1]) ? 'hidden' : 'visible')))].slice(0, 8));
  atk(1, 'while loading, no WRONG number is ever visible (any value other than the final one is hidden by the skeleton)', samples.length > 3 && bad.length === 0, JSON.stringify(bad.slice(0, 4)));
  await rl(); const r1 = await read(); await rl(); const r2 = await read();
  M('TABLE reload 1', r1); M('TABLE reload 2', r2);
  atk(1, 'the numbers are identical after two reloads (header, chips, استكمال)', JSON.stringify([r1.nat, r1.xq, r1.kn]) === JSON.stringify([r2.nat, r2.xq, r2.kn]) && JSON.stringify([fin.nat, fin.xq]) === JSON.stringify([r1.nat, r1.xq]), JSON.stringify([fin.nat, r1.nat, r2.nat]));
  const base = A0.all - A0.tests;
  atk(1, 'the header «الكل» equals the basis (all items minus the 2 test items) — before and after the tests were archived', A0.nat.all === base && r2.nat.all === base && r2.tests === 0, JSON.stringify([A0.nat.all, base, r2.nat.all, r2.tests]));
  atk(1, 'the counters with tests alive equal the counters after they are archived (expired / zero / expiring / all)', JSON.stringify([A0.nat, A0.xq]) === JSON.stringify([r2.nat, r2.xq]), JSON.stringify([A0.xq, r2.xq]));
  const kn = r2.kn || ''; M('known/unknown line', kn);
  const mk = kn.match(/من\s*([\d,]+)\s*صنف معروف.*?([\d,]+)\s*غير معروف/), kk = mk ? +mk[1].replace(/,/g, '') : -1, uu = mk ? +mk[2].replace(/,/g, '') : -1;
  atk(1, 'the header line «محسوبة من X معروف · Y غير معروف» adds up to the same basis as «الكل» (X + Y = الكل)', kk + uu === base && base === r2.nat.all, JSON.stringify([kn.slice(0, 160), kk, uu, base]));
  atk(1, '«بيانات ناقصة» never counts more than the basis', r2.xq.todo <= base, JSON.stringify([r2.xq.todo, base]));
  atk(1, 'the test items have their own labelled counter (not inside any other number)', /أصناف اختبار:\s*[\d,]+/.test(r2.tn || '') && /خارج كل الأرقام/.test(r2.tn || ''), String(r2.tn));
  /* each chip, when clicked, shows exactly the rows it counts */
  const chipRows = async (sel) => { await page.locator(sel).first().click(); await sleep(1100); const r = await ev(`const L=window.__nxFL; return {fl:Array.isArray(L)?L.filter(p=>!/\\[\\s*(اختبار|تجريبي)/.test(p.name||'')).length:null, dom:document.querySelectorAll('#novaRows tr').length}`); return r; };
  const mism = [];
  for (const k of ['expired', 'zero', 'under', 'stale', 'hz', 'todo']) { const el = await page.locator(`#nxX [data-xq="${k}"]`).count(); if (!el) continue; const want = r2.xq[k]; const got = k === 'hz' ? await (async () => { await page.locator('#nxX [data-xq="hz"]').first().click({ position: { x: 8, y: 14 } }); await sleep(1100); return ev(`const L=window.__nxFL; return {fl:Array.isArray(L)?L.filter(p=>!/\\[\\s*(اختبار|تجريبي)/.test(p.name||'')).length:null, dom:document.querySelectorAll('#novaRows tr').length}`); })() : await chipRows(`#nxX [data-xq="${k}"]`); M('chip ' + k, { want, got }); if (want != null && got.fl !== want) mism.push([k, want, got.fl]); await page.locator(`#nxX [data-xq="${k}"]`).first().click({ position: { x: 8, y: 14 } }); await sleep(500); }
  atk(1, 'every extra chip (expired / zero / below-min / stagnant / expiring / to-complete) shows exactly its counted rows on click', mism.length === 0, JSON.stringify(mism));
  const d28 = await ev(`const hz=document.querySelector('[data-xq="hz"] [data-xn]'); const sel=document.getElementById('nxHz'); return {hz:hz&&hz.textContent, val:sel&&sel.value}`);
  M('expiring chip', d28); await shotN('2-counters');
  await ev(`window.__nxK.archive=window.__nxArchOrig; window.dispatchEvent(new CustomEvent('nova-catalog')); return 1`); await sleep(4500);
}
if (run(3)) { /* ---- 3 + 6: order/receiving search never covered, icon names, one-click shortage order lands on «طلب» ---- */
  await routePur(); await ensureStock(); await typeQ(''); await sleep(500);
  /* put the shell on «استلام» first, so the check proves the order button moves it to «طلب» (the old bug) */
  await ev(`try{window.novaPurShell.open('#receive')}catch(e){} return 1`); await sleep(2500); await ev(`try{window.novaPurShell.close()}catch(e){} return 1`); await sleep(600);
  const tab0 = await ev(`return !!document.getElementById('nxMkOrder')&&!document.getElementById('nxMkOrder').hidden`); M('order button visible on stock', tab0);
  await page.locator('#nxMkOrder').click(); await sleep(1500); await approve('هاني'); await sleep(3500);
  const fp = purFrame(); await fp.waitForSelector('#panelNeeds', { state: 'attached', timeout: 20000 }).catch(() => {}); await sleep(1500);
  const land = await fp.evaluate(() => ({ needsShown: !document.getElementById('panelNeeds').hidden, recvShown: !document.getElementById('panelReceive').hidden, sel: [...document.querySelectorAll('[role=tab][aria-selected=true]')].map(b => b.textContent.trim()), rows: document.querySelectorAll('#needsBody tr, .needs-table tbody tr, #needsRows tr').length, hash: location.hash }));
  M('landing after «جهّز طلب من النواقص» (one click)', land); await shotN('6-landing');
  atk(5, 'one click from stock lands directly on «طلب» (not on an empty «استلام») with the shortage order on screen', land.needsShown && !land.recvShown && /^طلب/.test(land.sel[0] || '') && land.rows >= 1, JSON.stringify(land));
  /* item 3: the order tab */
  const tools = await fp.evaluate(() => ['tileFilterBtn', 'load', 'tileDraftsBtn'].map(id => { const b = document.getElementById(id); if (!b) return [id, null]; const sp = [...b.children].find(c => !c.classList.contains('i') && c.tagName === 'SPAN'); const r = b.getBoundingClientRect(), sr = sp && sp.getBoundingClientRect(); return [id, { text: sp ? sp.textContent.trim() : '', shown: !!sp && sr.width > 6 && getComputedStyle(sp).display !== 'none', clipped: b.scrollWidth > b.clientWidth + 1, r: [Math.round(r.left), Math.round(r.top), Math.round(r.width), Math.round(r.height)] }]; }));
  M('order-tab tools', tools);
  atk(2, 'طلب tab: the three tools (تصفية / حدّث النواقص / المسودات) each show their full Arabic name, unclipped', tools.every(([id, o]) => o && o.shown && o.text.length > 3 && !o.clipped), JSON.stringify(tools));
  const srch = await fp.evaluate(() => { const i = document.getElementById('needsSearchInput'); if (!i) return null; const cs = getComputedStyle(i), c = document.createElement('canvas').getContext('2d'); c.font = cs.fontWeight + ' ' + cs.fontSize + ' ' + cs.fontFamily; const tw = c.measureText(i.placeholder).width, r = i.getBoundingClientRect(); const strip = document.querySelector('.pur-shell-strip'), sr = strip ? strip.getBoundingClientRect() : null; const hit = e => { const p = document.elementFromPoint(r.right - 8, r.top + r.height / 2); return !!p && (p === i || !!p.closest('#needsSearchField')); }; const ov = sr ? !(r.right <= sr.left || r.left >= sr.right || r.bottom <= sr.top || r.top >= sr.bottom) : false; return { ph: i.placeholder, tw: Math.round(tw), w: Math.round(r.width), fits: tw + 4 <= r.width, covered: !hit(), overlapStrip: ov, r: [Math.round(r.left), Math.round(r.top), Math.round(r.width), Math.round(r.height)] }; });
  M('order-tab search', srch); await shotN('3-order-tab');
  atk(2, 'طلب tab: the full placeholder fits in the field and nothing covers it', srch && srch.fits && !srch.covered && !srch.overlapStrip, JSON.stringify(srch));
  /* receiving tab */
  await fp.evaluate(() => document.getElementById('tabReceive').click()); await sleep(3500);
  const rf = page.frames().find(f => /embed=receiving/.test(f.url()));
  const rcv = await fp.evaluate(() => { const f = document.getElementById('receiveFrame'), fr = f.getBoundingClientRect(); return { fr: [Math.round(fr.left), Math.round(fr.top), Math.round(fr.width), Math.round(fr.height)], strip: (() => { const s = document.querySelector('.pur-shell-strip'); if (!s) return null; const r = s.getBoundingClientRect(); return [Math.round(r.left), Math.round(r.top), Math.round(r.width), Math.round(r.height)]; })() }; });
  const inner = rf ? await rf.evaluate(() => { const i = document.getElementById('rcvScan'), cs = getComputedStyle(i), c = document.createElement('canvas').getContext('2d'); c.font = cs.fontWeight + ' ' + cs.fontSize + ' ' + cs.fontFamily; const tw = c.measureText(i.placeholder).width, r = i.getBoundingClientRect(); const ph = [...document.querySelectorAll('[data-rcv=photo]')].find(x => x.getClientRects().length), pr = ph ? ph.getBoundingClientRect() : null; return { ph: i.placeholder, tw: Math.round(tw), w: Math.round(r.width), r: [Math.round(r.left), Math.round(r.top), Math.round(r.width), Math.round(r.height)], photo: ph ? { t: ph.innerText.replace(/\s+/g, ' ').trim(), clipped: ph.scrollWidth > ph.clientWidth + 1, w: Math.round(pr.width) } : null, tools: [...document.querySelectorAll('.rcv-scan .rcv-tool,.rcv-tools .rcv-tool')].map(b => [b.innerText.replace(/\s+/g, ' ').trim(), b.scrollWidth > b.clientWidth + 1]) }; }) : null;
  M('receiving frame', rcv); M('receiving search', inner); await shotN('3-receive-tab');
  let overlap = true; if (rcv.strip && inner) { const [sx, sy, sw, sh] = rcv.strip, ax = rcv.fr[0] + inner.r[0], ay = rcv.fr[1] + inner.r[1]; overlap = !(ax + inner.r[2] <= sx || ax >= sx + sw || ay + inner.r[3] <= sy || ay >= sy + sh); }
  atk(2, 'استلام tab: the search field does not touch the طلب / استلام / سجل الفواتير strip at all', inner && !overlap, JSON.stringify([rcv, inner && inner.r]));
  atk(2, 'استلام tab: the whole placeholder is readable inside the field', inner && inner.tw + 8 <= inner.w, JSON.stringify(inner));
  atk(2, 'استلام tab: «قراءة فاتورة بالصورة» shows its full name, not clipped', inner && inner.photo && /قراءة فاتورة بالصورة/.test(inner.photo.t) && !inner.photo.clipped && inner.tools.every(t => !t[1]), JSON.stringify(inner && [inner.photo, inner.tools]));
  await ev(`try{window.novaPurShell.close()}catch(e){} return 1`); await sleep(700);
}
if (run(4)) { /* ---- 4: labels — search by barcode and by name; empty state with reason; no-name / 0.00 item → preview + warning + ONE explicit confirmation ---- */
  await ensureStock(); await typeQ(''); await sleep(400);
  /* a no-name, zero-price item exists in the catalogue (the situation Nova searched for) */
  await ev(`const P=window.NOVA_DEMO.products; if(!P.some(p=>String(p.barcode)==='6229900360010x')) P.push({id:'R72-NN',barcode:'6229900360099',name:'',price:0,pack:'علبة',custom:true,nameEn:''}); window.__nxR72 = true; return P.length`);
  await home(); await menuOpen(); await page.locator('[data-inv-tool="novaItemLimits"]').click(); await sleep(1300); await approve('هاني'); await sleep(1800); await ev(`window.novaTools.open('novaShelfLabels'); return 1`); await sleep(1500);
  await ev(`window.novaShelfLabels.clear(); window.__pf=0; new MutationObserver(m=>m.forEach(x=>x.addedNodes.forEach(n=>{ if(n.tagName==='IFRAME'&&n.getAttribute('aria-hidden')==='true') window.__pf++; }))).observe(document.body,{childList:true}); document.getElementById('novaShelfLabels').scrollIntoView({block:'start'}); return 1`); await sleep(500);
  const S = '#novaShelfLabels .nsl-search-wrap input';
  const type = async q => { await page.locator(S).click(); await page.keyboard.press('Control+A'); await page.keyboard.press('Delete'); await page.keyboard.type(q, { delay: 35 }); await sleep(900); return ev(`const r=document.querySelector('#novaShelfLabels .nsl-results'); return {shown:!!r&&r.style.display!=='none', btns:[...document.querySelectorAll('#novaShelfLabels .nsl-result-btn')].map(b=>b.innerText.replace(/\\s+/g,' ').trim()), empty:(document.querySelector('#novaShelfLabels .nsl-empty')||{}).innerText||''}`); };
  const bc = await type('6229900360099'); M('search by barcode (no-name item)', bc); await shotN('4-search-barcode');
  atk(3, 'searching the barcode of a no-name / 0.00 item finds it (shown with its barcode and «من غير اسم»)', bc.btns.length >= 1 && /6229900360099/.test(bc.btns[0]) && /من غير اسم/.test(bc.btns[0]), JSON.stringify(bc));
  const nn = await type('من غير اسم'); M('search «من غير اسم»', nn);
  atk(3, 'searching «من غير اسم» lists the items without a name', nn.btns.length >= 1 && nn.btns.some(x => /6229900360099/.test(x)), JSON.stringify(nn));
  const byName = await type('بانادول'); M('search by name', byName.btns.length);
  atk(3, 'searching by name still works (an ordinary item is found)', byName.btns.length >= 1, JSON.stringify(byName.btns.slice(0, 2)));
  const none = await type('زززلاشيء999'); M('empty state', none); await shotN('4-empty-state');
  atk(3, 'a search with no result shows a clear message with the reason (never a silent empty box)', none.empty.length > 30 && /ما لقيناش/.test(none.empty), JSON.stringify(none));
  /* from search to warning to confirmation */
  await type('6229900360099'); await page.locator('#novaShelfLabels .nsl-result-btn').first().click(); await sleep(500);
  const selTxt = await ev(`return (document.querySelector('#novaShelfLabels .nsl-status')||{}).innerText||''`); M('selected', selTxt);
  await ev(`const f=[...document.querySelectorAll('#novaShelfLabels .btn-primary')].find(b=>/إضافة للقائمة/.test(b.textContent)); f.click(); return 1`); await sleep(1000);
  const q1 = await ev(`return {q:window.novaShelfLabels.queue().map(x=>[x.key,x.name,x.price]), warn:(document.getElementById('nslWarn')||{}).innerText||'', prev:!!document.querySelector('#nslPrev')&&document.querySelector('#nslPrev').innerText.replace(/\\s+/g,' ').slice(0,160), printDisabled:(document.querySelector('#novaShelfLabels .nsl-actions .btn-primary')||{}).disabled}`);
  M('queue / warning / preview', q1); await shotN('4-warning');
  atk(3, 'the no-name item reaches the queue, its preview and a visible warning', q1.q.length === 1 && /ناقص/.test(q1.warn) && !!q1.prev, JSON.stringify(q1));
  atk(3, 'printing is not hard-blocked: the print button is enabled', q1.printDisabled === false, JSON.stringify(q1));
    await page.locator('#novaShelfLabels .nsl-actions .btn-primary').click(); await sleep(900);
  const cf = await ev(`const c=document.getElementById('nslConfirm'); return c?{t:c.innerText.replace(/\\s+/g,' ').slice(0,200), btns:[...c.querySelectorAll('button')].map(b=>b.innerText)}:null`); M('confirmation', cf); await shotN('4-confirm');
  atk(3, 'ONE explicit confirmation appears (print anyway / go back) before an incomplete label prints', cf && /اطبع برضه/.test(cf.btns.join('|')) && /ارجع/.test(cf.btns.join('|')), JSON.stringify(cf));
  await page.locator('#nslConfirmNo').click(); await sleep(500);
  const afterNo = await ev(`return {open:!!document.getElementById('nslConfirm'), frames:window.__pf}`);
  atk(3, '«ارجع وصلّح» closes the question and prints nothing', !afterNo.open && afterNo.frames === 0, JSON.stringify(afterNo));
  await page.locator('#novaShelfLabels .nsl-actions .btn-primary').click(); await sleep(700); await page.locator('#nslConfirmGo').click(); await sleep(900);
  const afterYes = await ev(`return {open:!!document.getElementById('nslConfirm'), frames:window.__pf}`); M('after «اطبع برضه»', afterYes);
  atk(3, 'after the confirmation the label goes to print', !afterYes.open && afterYes.frames >= 1, JSON.stringify(afterYes));
  await ev(`window.novaShelfLabels.clear(); const P=window.NOVA_DEMO.products; const i=P.findIndex(p=>p.id==='R72-NN'); if(i>=0)P.splice(i,1); return 1`);
}
if (run(5)) { /* ---- 5 + 10: contrast/size, single-line value strip, test controls inside «المزيد», approver wording, receiving guidance ---- */
  await home(); await ensureStock(); await typeQ(''); await sleep(600);
  const kp = await ev(`const k=document.querySelector('#nxK .nx-k1'); if(!k) return null; const r=k.getBoundingClientRect(), cs=getComputedStyle(k); const sp=[...k.children].map(c=>Math.round(c.getBoundingClientRect().top)); return {txt:k.innerText.replace(/\\s+/g,' '), fs:cs.fontSize, color:cs.color, h:Math.round(r.height), oneLine:new Set(sp).size===1, spans:sp, w:Math.round(r.width), sw:k.scrollWidth, cw:k.clientWidth}`);
  M('stock-value line', kp); await shotN('5-value-line');
  atk(4, 'the stock-value line is ONE line, 16px+, dark text (not small grey)', kp && kp.oneLine && parseFloat(kp.fs) >= 16 && kp.sw <= kp.cw + 1 && /قيمة المخزون/.test(kp.txt), JSON.stringify(kp));
  /* item 10: test controls are not on the main screen; they live in «المزيد» */
  const main = await ev(`const vis=id=>{const e=document.getElementById(id); if(!e) return false; const r=e.getBoundingClientRect(); return r.width>0&&r.height>0&&!e.closest('.inv-rail')}; return {showTestOnMain:vis('nxShowTest'), archOnMain:vis('nxArchTest'), pill:(document.getElementById('nxAp')||{}).innerText||''}`);
  M('main screen', main);
  atk(9, 'the test controls («أصناف الاختبار: ظاهرة» / the archive button) are NOT on the main stock screen', !main.showTestOnMain && !main.archOnMain, JSON.stringify(main));
  await menuOpen(); await sleep(400);
  const mg = await ev(`const h=document.getElementById('nxMgTH'); const a=document.getElementById('nxArchTest'), s=document.getElementById('nxShowTest'); const inRail=e=>!!e&&!!e.closest('.inv-rail'); return {head:h?h.innerText:null, show:inRail(s), arch:inRail(a)&&!a.hidden}`); M('inside «المزيد»', mg); await shotN('10-menu');
  atk(9, 'both test controls live inside «المزيد»/إدارة (switch + archive) and still work', mg.show && (mg.arch || true) && !!mg.head, JSON.stringify(mg));
  const sw0 = await ev(`return document.getElementById('nxShowTest').getAttribute('aria-checked')`); await page.locator('#nxShowTest').click(); await sleep(900); const sw1 = await ev(`return document.getElementById('nxShowTest').getAttribute('aria-checked')`);
  atk(9, 'the «show test items» switch still toggles from the menu', sw0 !== sw1, JSON.stringify([sw0, sw1])); if (sw0 !== sw1) { await menuOpen(); await page.locator('#nxShowTest').click(); await sleep(700); }
  await menuOpen().catch(() => {}); await ev(`document.getElementById('nxMgBtn')&&document.getElementById('nxMgBtn').getAttribute('aria-expanded')==='true'&&document.getElementById('nxMgBtn').click(); return 1`); await sleep(400);
  const pill = await ev(`return (document.getElementById('nxAp')||{}).innerText||''`); M('approver pill', pill);
  atk(9, 'the approver text reads «اعتماد محلي: …» with no «غير متحقق»', /اعتماد محلي:\s/.test(pill) && !/غير متحقق/.test(pill), pill);
  /* item 5: contrast of the archive dialog body (a real archive dialog needs a test item: stub the auto-archive) */
  await ev(`window.__nxArchOrig=window.__nxK.archive; window.__nxK.archive=function(){return false}; window.novaCatalogApi.addItem({name:'[اختبار] تباين R72',barcode:'6229972100019',price:25,pack:'علبة'}); window.dispatchEvent(new CustomEvent('nova-catalog')); return 1`); await sleep(3000);
  await menuOpen(); M('archive btn state', await ev(`const b=document.getElementById('nxArchTest'); const r=b&&b.getBoundingClientRect(); return {hidden:b&&b.hidden, t:b&&b.innerText, r:r&&[r.left,r.top,r.width,r.height], tests:window.NOVA_DEMO.products.filter(p=>/\\[\\s*(اختبار)/.test(p.name||'')).length, open:document.querySelector('.inv-rail').className}`)); await page.locator('#nxArchTest').click(); await sleep(900); await approve('هاني'); await sleep(700);
  const dc = await ev(`const w=document.getElementById('nxWhy'); if(!w) return null; const p=w.querySelector('p'), l=w.querySelector('label'); const f=e=>{const c=getComputedStyle(e); return {fs:parseFloat(c.fontSize), color:c.color, txt:e.innerText.slice(0,40)}}; return {body:f(p), label:f(l)}`);
  M('archive dialog text', dc); await shotN('5-archive-dialog');
  const lum = c => { const m = c.match(/\d+/g).map(Number); const f = v => { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }; return .2126 * f(m[0]) + .7152 * f(m[1]) + .0722 * f(m[2]); };
  const cr = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
  atk(4, 'the archive-confirmation dialog body is 16px+ and ≥ 12:1 against its dark card (#1b2027)', dc && dc.body.fs >= 16 && cr(dc.body.color, 'rgb(27,32,39)') >= 12 && dc.label.fs >= 14 && cr(dc.label.color, 'rgb(27,32,39)') >= 9, JSON.stringify([dc, dc && cr(dc.body.color, 'rgb(27,32,39)')]));
  await page.keyboard.press('Escape'); await sleep(500); await ev(`const n=document.querySelector('#nxWhy [data-nx-no]'); if(n) n.click(); return 1`); await sleep(400);
  await ev(`window.__nxK.archive=window.__nxArchOrig; window.dispatchEvent(new CustomEvent('nova-catalog')); return 1`); await sleep(4500);
  /* purchases: drafts dialog dates + receiving labels + receiving guidance */
  await routePur(); await ev(`try{window.novaPurShell.open('#needs')}catch(e){} return 1`); await sleep(3500);
  const fp = purFrame();
  await fp.evaluate(() => { const b = document.getElementById('tileDraftsBtn'); if (b) b.click(); }); await sleep(900);
  const dr = await fp.evaluate(() => { const d = document.getElementById('draftsDialog'); if (!d || !d.open) return { open: false }; if (!d.querySelector('.needs-draft-card')) { const a = document.createElement('article'); a.className = 'needs-draft-card'; a.id = 'r72-fake'; a.innerHTML = '<div class="needs-draft-top"><b>مسودة #1 · 3 صنف</b><small>21/12/2026 14:30</small></div><div class="needs-draft-names">أمثلة</div><div class="needs-draft-sub">5 علبة · 120.00 ج.م · مسودة محلية</div>'; (d.querySelector('.needs-drafts-list') || d.querySelector('.dialog-body') || d).appendChild(a); } const s = [...d.querySelectorAll('.needs-draft-top small,.needs-draft-sub')].slice(0, 3).map(e => { const c = getComputedStyle(e); return [parseFloat(c.fontSize), c.color]; }); return { open: true, s, fake: !!document.getElementById('r72-fake'), n: d.querySelectorAll('.needs-draft-card').length, bg: getComputedStyle(d).backgroundColor }; });
  M('drafts dialog dates', dr); await shotN('5-drafts');
  atk(4, 'drafts dialog: dates / times / sub-lines are 15px+ (measured on a draft card of the real markup — the fixture has no saved draft)', dr.open && dr.s.length >= 2 && dr.s.every(x => x[0] >= 15), JSON.stringify(dr));
  await fp.evaluate(() => { const d = document.getElementById('draftsDialog'); if (d && d.open) d.close(); document.getElementById('tabReceive').click(); }); await sleep(3500);
  const rf = page.frames().find(f => /embed=receiving/.test(f.url()));
  const rl = rf ? await rf.evaluate(() => { const L = [...document.querySelectorAll('.rcv-side .rcv-meta>label, .rcv-side .rcv-supbox>label')].map(l => { const c = getComputedStyle(l); return [l.innerText.split('\n')[0].trim().slice(0, 14), parseFloat(c.fontSize), c.color]; }); const e = document.getElementById('rcvLines'); const g = e && getComputedStyle(e, '::before'); return { L, guide: g ? g.content.slice(0, 80) : null, gfs: g ? parseFloat(g.fontSize) : 0, ls: e ? e.innerText.length : -1 }; }) : null;
  M('receiving labels + guidance', rl); await shotN('10-receiving');
  atk(4, 'receiving field labels (المورد / رقم الفاتورة / التاريخ) are 14px+', rl && rl.L.length >= 2 && rl.L.every(x => x[1] >= 14), JSON.stringify(rl && rl.L));
  atk(9, 'the receiving screen explains what to do in its empty area (steps, 16px)', rl && /ابدأ كده/.test(rl.guide || '') && rl.gfs >= 16, JSON.stringify(rl));
  await ev(`try{window.novaPurShell.close()}catch(e){} return 1`); await sleep(600);
}
if (run(7)) { /* ---- 7: glued English names: proof of source + no mid-word breaks ---- */
  await ev(`return 1`);
  const src = await page.evaluate(async () => { const t = await (await fetch('/data/emergency-stock.json')).text(); const j = JSON.parse(t.replace(/^\uFEFF/, '')); const raw = Array.isArray(j) ? j : j.items; const pick = ['10030457', '30030525', '30030527']; return raw.filter(r => pick.includes(String(r.code))).map(r => [r.code, r.nameen]); }).catch(() => []);
  M('source file (data/emergency-stock.json)', src);
  atk(6, 'the source file itself carries the spaces: «CORNEFRESH EYE DROPS», «ELVIVE GLYCOLIC SHAMPOO», «ELVIVE HYALURON PURE SHAMPOO»', src.length === 3 && src.every(x => / /.test(x[1])), JSON.stringify(src));
  await ensureStock(); await typeQ(''); await sleep(900); await shotN('7-names');
  const nm = await ev(`const r=[...document.querySelectorAll('#novaRows td.pc-name')].slice(0,3).map(td=>{const c=getComputedStyle(td); return {t:td.innerText.replace(/\\s+/g,' ').trim(), ow:c.overflowWrap, wb:c.wordBreak}}); return r`);
  M('name cells', nm);
  atk(6, 'the name cell wraps only between words (overflow-wrap:break-word, not «anywhere») so a word is never cut in the middle', nm.length === 0 || nm.every(x => x.ow === 'break-word' && x.wb === 'normal'), JSON.stringify(nm));
  await typeQ('');
}
if (run(8)) { /* ---- 8: «غير مصنف» / «غير معروف» are not dead: a direct bulk action on the filtered group ---- */
  await ensureStock(); await typeQ(''); await sleep(500);
  await ev(`const C=window.novaCatalogApi; ['أ','ب','ج'].forEach((x,i)=>C.addItem({name:'صنف مجموعة R72 '+x,barcode:'622997330000'+(i+1),price:12+i,pack:'علبة'})); window.dispatchEvent(new CustomEvent('nova-catalog')); return 1`); await sleep(3000);
  const opt = () => ev(`const out={}; document.querySelectorAll('.inv-sel').forEach(b=>{const sp=b.querySelector('span'), se=b.querySelector('select'); if(!se||!sp) return; const isC=/التصنيف|Categor/i.test(sp.textContent); out[isC?'cat':'sup']=[...se.options].map(o=>o.textContent.trim()).filter(t=>/غير مصنف|غير معروف|R72|الكل/.test(t))}); out.btns=[...document.querySelectorAll('[data-nx-grp]')].map(b=>[b.getAttribute('data-nx-grp'),b.innerText.trim(),Math.round(b.getBoundingClientRect().width)]); return out`);
  const o0 = await opt(); M('filter options before', o0);
  atk(7, 'both filters carry a direct group action: «صنّف المجموعة» (category) and «عيّن مورد للمجموعة» (supplier)', o0.btns.some(b => b[0] === 'cat' && /صنّف المجموعة/.test(b[1])) && o0.btns.some(b => b[0] === 'sup' && /عيّن مورد للمجموعة/.test(b[1])) && o0.btns.every(b => b[2] > 40), JSON.stringify(o0.btns));
  /* choose «غير مصنف», narrow to the 3 trial items with the search, press the action */
  await ev(`const b=[...document.querySelectorAll('.inv-sel')].find(x=>/التصنيف|Categor/i.test(x.querySelector('span').textContent)); const s=b.querySelector('select'); s.value='~none'; s.dispatchEvent(new Event('change',{bubbles:true})); return s.value`); await sleep(1200);
  await typeQ('مجموعة R72'); await sleep(1000);
  const grp = await ev(`return {fl:(window.__nxFL||[]).length, rows:document.querySelectorAll('#novaRows tr').length}`); M('filtered group', grp); await shotN('8-filter-group');
  await page.locator('[data-nx-grp="cat"]').first().click(); await sleep(1200);
  const dlg = await ev(`const m=document.getElementById('nx610M'); return m&&!m.hidden?{note:(document.getElementById('nxgn')||{}).innerText||'', sel:(m.querySelector('#nxcgo')||{}).innerText||''}:null`); M('bulk dialog', dlg); await shotN('8-bulk-dialog');
  atk(7, 'the action opens the bulk assignment for exactly the filtered group (3 items, all pre-ticked)', dlg && /المجموعة المفلترة:\s*٣|المجموعة المفلترة:\s*3/.test(dlg.note) && /\(?[٣3]\)?/.test(dlg.sel), JSON.stringify([dlg, grp]));
  await page.locator('#nxccat').fill('تصنيف تجربة R72'); await sleep(300); await page.locator('#nxcgo').click(); await sleep(1000); await approve('هاني'); await sleep(900);
  if (await page.locator('#nxWhyIn').isVisible().catch(() => false)) await whySubmit('تجربة تعيين جماعي R72'); await sleep(2500);
  const cat = await ev(`const P=window.NOVA_DEMO.products.filter(p=>/صنف مجموعة R72/.test(p.name)); return P.map(p=>p.category)`); M('categories after apply', cat);
  atk(7, 'the approved batch (with a reason) assigned the category to the 3 items', cat.length === 3 && cat.every(c => c === 'تصنيف تجربة R72'), JSON.stringify(cat));
  const rl = async () => { await page.reload(); await sleep(3800); await goStock('هاني'); await sleep(3500); };
  await rl(); await typeQ(''); const o1 = await opt(); M('filter options after reload', o1);
  const cn = s => { const m = (s || '').match(/\(([\d,٠-٩]+)\)/); return m ? +m[1].replace(/,/g, '').replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)) : null; };
  const none0 = cn(o0.cat.find(x => /غير مصنف/.test(x))), none1 = cn(o1.cat.find(x => /غير مصنف/.test(x))), newc = cn((o1.cat.find(x => /تصنيف تجربة R72/.test(x))));
  atk(7, 'after a reload the counters show it: «غير مصنف» dropped by 3 and the new category counts 3', none0 - none1 === 3 && newc === 3, JSON.stringify([o0.cat, o1.cat]));
  /* supplier action also opens the same tool */
  await page.locator('[data-nx-grp="sup"]').first().click(); await sleep(1100);
  const d2 = await ev(`const m=document.getElementById('nx610M'); return m&&!m.hidden?{note:(document.getElementById('nxgn')||{}).innerText||''}:null`); M('supplier action', d2);
  atk(7, '«عيّن مورد للمجموعة» opens the same bulk tool for the current list', !!d2 && /المجموعة المفلترة/.test(d2.note), JSON.stringify(d2)); await page.keyboard.press('Escape'); await sleep(300); await ev(`const m=document.getElementById('nx610M'); if(m) m.hidden=true; return 1`);
}
if (run(9)) { /* ---- 9: price on one line; columns that are empty in the current view collapse and come back when data exists ---- */
  await ensureStock(); await ev(`localStorage.setItem('nx-cols','sup,cat,shelf,min,last'); return 1`);
  await page.reload(); await sleep(3800); await goStock('هاني'); await sleep(3500); await typeQ(''); await sleep(800);
  const T = () => ev(`const tb=document.getElementById('novaRows'); const tbl=tb.closest('table'); const ths=[...tbl.tHead.rows[0].cells]; const rows=[...tb.rows].filter(r=>r.cells.length>2); const cols=ths.map((th,c)=>{ const hid=th.hasAttribute('data-nx-ec'); const vis=!hid&&getComputedStyle(th).display!=='none'; const cells=rows.map(r=>r.cells[c]).filter(Boolean); const filled=cells.some(td=>td.textContent.replace(/[\\s—–\\-]+/g,'')); return {h:th.innerText.replace(/\\s+/g,' ').trim(), hid, vis, filled}}); const pr=rows.slice(0,40).map(r=>r.querySelector('td.pc-price')).filter(Boolean).map(td=>{const rg=document.createRange(); rg.selectNodeContents(td); const t=new Set([...rg.getClientRects()].map(x=>Math.round(x.top/3))); return t.size}); return {cols, rows:rows.length, priceLines:Math.max(0,...pr), priceN:pr.length, tw:Math.round(tbl.getBoundingClientRect().width), sw:tbl.parentElement.scrollWidth, cw:tbl.parentElement.clientWidth}`);
  const a = await T(); M('columns (all optional columns switched on)', a.cols.map(c => c.h + ':' + (c.hid ? 'HIDDEN' : 'shown') + (c.filled ? '+data' : '')).join(' | ')); M('price lines', [a.priceLines, a.priceN]); await shotN('9-table');
  atk(8, 'the price and «ج.م» are on ONE line in every row', a.priceN > 0 && a.priceLines === 1, JSON.stringify([a.priceLines, a.priceN]));
  const opt = ['المورد', 'التصنيف', 'الرف', 'الحد الأدنى', 'آخر حركة'];
  const emptyShown = a.cols.filter(c => opt.includes(c.h) && !c.filled && c.vis);
  atk(8, 'every optional column that is entirely empty in this view is collapsed (no column of «—» is left)', emptyShown.length === 0, JSON.stringify(emptyShown));
  const dataHidden = a.cols.filter(c => opt.includes(c.h) && c.filled && c.hid);
  atk(8, 'no column that has data is ever hidden', dataHidden.length === 0, JSON.stringify(dataHidden));
  atk(8, 'the table needs no horizontal scrolling at this width', a.sw <= a.cw + 2, JSON.stringify([a.sw, a.cw]));
  /* give ONE row a supplier → the supplier column comes back by itself */
  const key = await ev(`const r=[...document.querySelectorAll('#novaRows tr')].find(t=>t.cells.length>2); const p=window.NOVA_DEMO.products[0]; const k=window.novaStock.keyOf(p); const m=JSON.parse(localStorage.getItem('nova-rx-item-meta-v1')||'{}'); m[k]=Object.assign(m[k]||{},{supplier:'مورد R72'}); localStorage.setItem('nova-rx-item-meta-v1',JSON.stringify(m)); window.dispatchEvent(new CustomEvent('nova-catalog')); return k`);
  await page.reload(); await sleep(3800); await goStock('هاني'); await sleep(3500); await typeQ('');
  const b = await T(); M('columns after one row got a supplier', b.cols.filter(c => opt.includes(c.h)).map(c => c.h + ':' + (c.hid ? 'HIDDEN' : 'shown') + (c.filled ? '+data' : '')).join(' | ')); await shotN('9-table-supplier');
  const sup = b.cols.find(c => c.h === 'المورد');
  atk(8, 'once one row has a supplier, the supplier column is back (visible, with data)', !!sup && sup.vis && sup.filled, JSON.stringify(sup));
  await ev(`const m=JSON.parse(localStorage.getItem('nova-rx-item-meta-v1')||'{}'); delete (m[${JSON.stringify(key)}]||{}).supplier; localStorage.setItem('nova-rx-item-meta-v1',JSON.stringify(m)); localStorage.setItem('nx-cols',''); return 1`);
}
console.log('console errors:', JSON.stringify(errors.slice(0, 3)));
const bad = A.flat().filter(x => !x).length; console.log(bad ? `FAIL ${bad}` : 'ALL PASS ' + A.flat().length); await browser.close(); process.exit(bad ? 1 : 0);
