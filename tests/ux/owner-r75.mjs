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
const shotN = async n => { if (SHOTS) await page.screenshot({ path: `${SHOTS}/r75-${n}-${W}.png` }); };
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
  const R = {}; for (const q of ['باراسيتامول', 'paracetamol', 'cetamol', 'سيتامول', 'cetal', 'panadol', 'ميدول']) { R[q] = await cmp(q); M('same query in both screens: ' + q, [R[q].sale, R[q].stock, R[q].missing]); }
  await ensureStock(); await typeQ('باراسيتامول'); await sleep(600); await shotN('1-stock-paracetamol');
  const nmS = (q) => R[q].st.names.join(' | ');
  atk(0, 'stock «باراسيتامول» now brings what the sale search brings (every sale row is also in the stock list) incl. ميدول / سيتامول / بانادول', R['باراسيتامول'].missing.length === 0 && R['باراسيتامول'].stock >= R['باراسيتامول'].sale && /ميدول/.test(nmS('باراسيتامول')) && /سيتامول/.test(nmS('باراسيتامول')) && /بانادول/.test(nmS('باراسيتامول')), JSON.stringify([R['باراسيتامول'].sale, R['باراسيتامول'].stock, R['باراسيتامول'].missing]));
  atk(0, 'stock «paracetamol» (Latin) brings the same set as the sale search', R['paracetamol'].missing.length === 0 && /ميدول|باراسيتامول/.test(nmS('paracetamol')), JSON.stringify([R['paracetamol'].sale, R['paracetamol'].stock, R['paracetamol'].missing]));
  for (const q of ['cetal', 'panadol', 'ميدول', 'سيتامول']) atk(0, 'same query «' + q + '»: every sale row is in the stock list (extras only the declared kind)', R[q].missing.length === 0 && R[q].stock >= R[q].sale, JSON.stringify([R[q].sale, R[q].stock, R[q].missing]));
  atk(0, 'the declared differences are written on the stock screen (ingredient search note: same result, order, what sale hides)', /بحث بالمادة الفعالة/.test(R['باراسيتامول'].st.note) && /نفس نتيجة بحث البيع/.test(R['باراسيتامول'].st.note), R['باراسيتامول'].st.note.slice(0, 260));
  /* 2: English */
  atk(1, '«cetamol» brings سيتامول (and not only سيفامول) in BOTH screens', /سيتامول/.test(nmS('cetamol')) && R['cetamol'].sa.rows.some(x => /سيتامول/.test(x)), JSON.stringify([R['cetamol'].st.names, R['cetamol'].sa.rows]));
  atk(1, '«paracetamol» brings the paracetamol items in both screens (باراسيتامول 500 + سيتال + بانادول)', ['باراسيتامول', 'سيتال', 'بانادول'].every(w => R['paracetamol'].sa.rows.some(x => x.includes(w)) && R['paracetamol'].st.names.some(x => x.includes(w))), JSON.stringify([R['paracetamol'].sa.rows.length, R['paracetamol'].st.names.length]));
  atk(1, 'noise check: «cetamol» does not bring unrelated names (سيفامول is allowed only as the weaker second tier; no antibiotics/other)', R['cetamol'].st.names.length <= 6, JSON.stringify(R['cetamol'].st.names));
  /* 4: announced order, known stock first */
  const sa2 = R['باراسيتامول'].sa; const idxMd = sa2.rows.findIndex(x => /ميدول/.test(x)), idxOth = sa2.rows.findIndex(x => /ستوبادول|سيتال/.test(x));
  atk(3, 'sale ingredient search: ميدول (known stock 22) is NOT behind unconfirmed items — it is in the first 2 rows', idxMd >= 0 && idxMd <= 1, JSON.stringify([idxMd, sa2.rows.slice(0, 6)]));
  atk(3, 'the order is announced in the sale heading (known stock, then unconfirmed, then out of stock last)', sa2.heads.some(h => /المعروف مخزونه الأول/.test(h) && /آخر/.test(h)), JSON.stringify(sa2.heads));
  const zi = sa2.rows.findIndex(x => /سيتامول 500 مجم 20 قرص \(عرض\)/.test(x)); 
  atk(3, 'the known-zero item (سيتامول عرض) is LAST among the ingredient rows in sale', zi === sa2.rows.length - 1 || (zi >= 0 && sa2.rows.slice(zi + 1).every(x => /سيتامول|\(اختبار\)|اختبار/.test(x))), JSON.stringify([zi, sa2.rows.length, sa2.rows.slice(-3)]));
  const stOrd = R['باراسيتامول'].st.names; const mdS = stOrd.findIndex(x => /ميدول/.test(x)), zS = stOrd.findIndex(x => /سيتامول 500 مجم 20 قرص \(عرض\)/.test(x));
  atk(3, 'same rule in stock: ميدول before the known-zero سيتامول', mdS >= 0 && zS > mdS, JSON.stringify([mdS, zS, stOrd.slice(0, 8)]));
  /* stability: the same query twice gives the same order */
  const again = await saleSet('باراسيتامول'); atk(3, 'the order is stable: the same search twice gives the same rows in the same order', JSON.stringify(again.rows) === JSON.stringify(sa2.rows), JSON.stringify([again.rows.length, sa2.rows.length]));
  await shotN('1-sale-paracetamol');
}
if (run(3)) { /* ---- 3: substitute safety: another strength / a compound is flagged, never a silent equivalent (item window AND sale) ---- */
  await ensureStock(); await typeQ(''); await sleep(500);
  await ev(`const P=window.NOVA_DEMO.products, S=window.novaStock; const mk=(id,bc,name,price,qty,gen,str)=>{ const p={id,barcode:bc,name,price,pack:'علبة',generic:gen,custom:true}; if(str) p.strength=str; P.push(p); if(qty>0){ const k=S.keyOf(p); S.addLot({key:k,name:p.name,lot:'L'+id,expiry:new Date(Date.now()+400*864e5).toISOString().slice(0,10),qty,cost:5}); } return p; };
    mk('R75-F','6229900750000','دواء فوكس R75 500 مجم',20,0,'Zolmitrex','500 مجم'); mk('R75-A','6229900750001','دواء مكافئ R75 500 مجم',18,6,'Zolmitrex','500 مجم'); mk('R75-B','6229900750002','دواء قوي R75 1000 مجم',30,4,'Zolmitrex','1000 مجم'); mk('R75-C','6229900750003','دواء مركب R75 500 مجم',35,5,'Zolmitrex + Caffeine','500 مجم'); mk('R75-D','6229900750004','دواء بلا تركيز R75',15,3,'Zolmitrex',''); mk('R75-E','6229900750005','دواء صفر معروف R75 500 مجم',12,0,'Zolmitrex','500 مجم'); window.novaStock.addLot && 0; return P.length`);
  await ev(`const p=window.NOVA_DEMO.products.find(x=>x.id==='R75-E'); p.stock=0; return window.novaStockNow(p)`);
  await typeQ('x'); await typeQ(''); await sleep(800);
  const fl = await ev(`const f=window.NOVA_DEMO.products.find(x=>x.id==='R75-F'); return window.__nxSubsOf(f,false).map(p=>({n:p.name, fl:window.__nxSubFlags(f,p).map(x=>x[0]+':'+x[1])}))`);
  M('shared subs + flags', fl);
  await ev(`window.novaItemCard.open('6229900750000'); return 1`); await sleep(2500);
  const rows = await ev(`const sec=document.getElementById('nx610Sec'); if(!sec) return null; sec.scrollIntoView({block:'center'}); return [...sec.querySelectorAll('.nx-alt')].map(b=>{const tr=b.closest('tr'); return {n:b.innerText.trim(), flags:[...tr.querySelectorAll('[data-nx-flag]')].map(x=>x.getAttribute('data-nx-flag')+':'+x.innerText.trim()), price:tr.cells[1].innerText.trim()}})`);
  M('item window alternatives', rows); await shotN('3-item-window');
  const rw = n => (rows || []).find(r => r.n.includes(n));
  atk(2, 'item window: «1000 مجم» is labelled «تركيز مختلف» (shows both strengths), not a silent equivalent', rw('قوي') && rw('قوي').flags.some(f => /^conc:.*تركيز مختلف.*1000.*500/.test(f)), JSON.stringify(rw('قوي')));
  atk(2, 'item window: the compound (+Caffeine) is labelled «فيه مادة إضافية» with the extra ingredient named', rw('مركب') && rw('مركب').flags.some(f => /^extra:.*فيه مادة إضافية.*(كافيين|Caffeine)/.test(f)), JSON.stringify(rw('مركب')));
  atk(2, 'item window: the true equivalent (same ingredient, same strength) carries NO flag', rw('مكافئ') && rw('مكافئ').flags.length === 0, JSON.stringify(rw('مكافئ')));
  atk(2, 'item window: an item whose strength is not recorded is flagged softly («التركيز غير مسجّل»)', rw('بلا تركيز') && rw('بلا تركيز').flags.some(f => /التركيز غير مسجّل/.test(f)), JSON.stringify(rw('بلا تركيز')));
  atk(2, 'item window: alternative prices carry «ج.م»', rows && rows.length >= 4 && rows.every(r => /ج\.م/.test(r.price)), JSON.stringify(rows && rows.map(r => r.price)));
  await page.keyboard.press('Escape'); await sleep(500); await ev(`const x=document.querySelector('.nova-ic-close,[data-ic-close]'); if(x) x.click(); return 1`); await sleep(400);
  await page.locator('[data-page="sale"]').first().click(); await sleep(1500);
  await page.locator('#mainSearchInput').click(); await page.keyboard.press('Control+A'); await page.keyboard.press('Delete'); await page.keyboard.type('دواء فوكس R75', { delay: 30 }); await sleep(1500);
  await ev(`const b=document.getElementById('suggestionsBox'); const a=b&&b.querySelector('.nx-ra[data-ra=subs]'); if(a) a.click(); return 1`); await sleep(2200);
  const sale = await ev(`const b=document.getElementById('suggestionsBox'); const kids=[...b.children]; const from=kids.findIndex(c=>c.classList.contains('nx-gh-sub')); const rows=kids.slice(from+1).filter(c=>c.classList.contains('suggestion-item')).map(c=>({n:(c.querySelector('.sugg-primary')||c).textContent.replace(/\\s+/g,' ').trim().slice(0,50), flags:[...c.querySelectorAll('[data-nx-flag]')].map(x=>x.getAttribute('data-nx-flag')+':'+x.textContent.trim()), pills:[...c.querySelectorAll('.nx-pill')].map(x=>x.textContent.trim())})); return {from, head:from>=0?kids[from].textContent.replace(/\\s+/g,' ').trim():'', rows}`);
  M('sale substitutes', sale); await shotN('3-sale-subs');
  const sw = n => (sale.rows || []).find(r => r.n.includes(n));
  atk(2, 'sale: «1000 مجم» substitute is labelled «تركيز مختلف»', sw('قوي') && sw('قوي').flags.some(f => /^conc:.*تركيز مختلف/.test(f)), JSON.stringify(sw('قوي')));
  atk(2, 'sale: the compound substitute is labelled «فيه مادة إضافية»', sw('مركب') && sw('مركب').flags.some(f => /^extra:.*فيه مادة إضافية/.test(f)), JSON.stringify(sw('مركب')));
  atk(2, 'sale: the true equivalent has no flag; the same flags as the item window for every substitute', sw('مكافئ') && sw('مكافئ').flags.length === 0 && rows && ['قوي', 'مركب', 'بلا تركيز', 'مكافئ'].every(n => JSON.stringify((sw(n) || {}).flags) === JSON.stringify((rw(n) || {}).flags)), JSON.stringify(sale.rows.map(r => [r.n, r.flags.length])));
  atk(2, 'sale: the substitutes keep the stock order (known stock first; the known-zero one LAST)', sale.rows.length >= 5 && /صفر معروف/.test(sale.rows[sale.rows.length - 1].n), JSON.stringify(sale.rows.map(r => r.n)));
  atk(2, 'the order + the flags are announced in the substitutes heading', /تركيزه أو تركيبته مختلفة متعلّم/.test(sale.head), sale.head);
  await page.keyboard.press('Control+A'); await page.keyboard.press('Delete'); await page.keyboard.press('Escape'); await sleep(500);
  await ev(`const P=window.NOVA_DEMO.products; for(let i=P.length-1;i>=0;i--) if(/^R75-[A-F]$/.test(P[i].id)) P.splice(i,1); return P.length`);
}
if (run(5)) { /* ---- 5: sale screen: the offers / points strip stays while an invoice runs (cash + named), compact, zero movement ---- */
  await ev(`localStorage.setItem('nova-rx-offers-v1', JSON.stringify({offers:[{id:'o-r74',type:'pct',pct:10,active:true,name:'خصم المسكنات',items:[],categories:['مسكنات'],from:'',to:'2027-01-31'}],coupons:[]})); return 1`);
  await page.locator('[data-page="sale"]').first().click(); await sleep(1500);
  await page.locator('#mainSearchInput').click(); await page.keyboard.press('Control+A'); await page.keyboard.press('Delete'); await page.keyboard.press('Escape'); await sleep(800);
  const lines = () => ev(`return document.querySelectorAll('.invoice-table tbody tr').length`);
  const snap = () => ev(`const out={}; const strip=document.getElementById('nxHome'); document.querySelectorAll('.pos-root button, .pos-root input, .pos-root select, .pos-root .invoice-table thead').forEach((e,i)=>{ if(strip&&strip.contains(e)) return; const r=e.getBoundingClientRect(); if(!r.width||!r.height) return; if(e.closest('.invoice-table tbody')) return; const k=e.id?(e.tagName+'|'+e.id):(e.tagName+'|'+(e.innerText||e.placeholder||'').replace(/\\s+/g,' ').trim().slice(0,12)); out[k]=[Math.round(r.left),Math.round(r.top),Math.round(r.width),Math.round(r.height)]; }); return out`);
  const stripInfo = () => ev(`const h=document.getElementById('nxHome'); if(!h||h.hidden) return null; const r=h.getBoundingClientRect(); const cs=getComputedStyle(h); const text=h.innerText.replace(/\\s+/g,' ').trim(); const btns=[...document.querySelectorAll('.pos-root button')].filter(b=>!h.contains(b)&&b.getBoundingClientRect().width>0).map(b=>b.getBoundingClientRect()); const inter=btns.filter(b=>!(b.right<=r.left||b.left>=r.right||b.bottom<=r.top||b.top>=r.bottom)).length; const rows=[...document.querySelectorAll('.invoice-table tbody tr')]; const sc=document.querySelector('.invoice-table'); return {text, rect:[Math.round(r.left),Math.round(r.top),Math.round(r.width),Math.round(r.height)], vis:cs.visibility!=='hidden'&&cs.display!=='none'&&r.height>0, inViewport:r.left>=0&&r.right<=innerWidth&&r.top>=0&&r.bottom<=innerHeight, btnOverlaps:inter, fs:[...h.querySelectorAll('.nx-hm')].map(s=>parseFloat(getComputedStyle(s).fontSize))}`);

  const addLine = async q => { await page.locator('#mainSearchInput').click(); await page.keyboard.press('Control+A'); await page.keyboard.press('Delete'); await page.keyboard.type(q, { delay: 30 }); await sleep(1300); await page.locator('#suggestionsBox .suggestion-item').first().click(); await sleep(900); };
  const delta = (a, b) => { let m = 0, miss = []; Object.keys(a).forEach(k => { if (!b[k]) { miss.push(k); return; } for (let i = 0; i < 4; i++) m = Math.max(m, Math.abs(a[k][i] - b[k][i])); }); return { max: m, missing: miss, n: Object.keys(a).length }; };
  const place = () => ev(`const h=document.getElementById('nxHome'); if(!h||h.hidden) return null; const r=h.getBoundingClientRect(); const b=document.getElementById('nxSaleBar').getBoundingClientRect(); const tot=[...document.querySelectorAll('.pos-root *')].find(e=>/^الإجمالي$/.test((e.firstElementChild?'':e.textContent).trim())); const conf=document.getElementById('btnCheckout').getBoundingClientRect(); return {r:[Math.round(r.left),Math.round(r.top),Math.round(r.width),Math.round(r.height)], bar:[Math.round(b.left),Math.round(b.top),Math.round(b.width),Math.round(b.bottom)], conf:[Math.round(conf.left),Math.round(conf.top),Math.round(conf.width),Math.round(conf.bottom)], beside: r.left>=b.left-2 && r.right<=b.right+2, below: r.top>=b.bottom-2, inView:r.top>=0&&r.bottom<=innerHeight&&r.left>=0&&r.right<=innerWidth}`);
  const same = (a, b) => a && b && a.r.every((v, i) => Math.abs(v - b.r[i]) <= 2);
  const e0 = await snap(); const p0 = await place(); const s0 = await stripInfo(); M('empty invoice: strip place', [p0, s0 && s0.text]); await shotN('5-empty');
  atk(4, 'empty invoice: ONE place — the strip sits in the pay column right under the total / confirm / receipt controls (same width as the column), fully inside the screen without scrolling', p0 && p0.beside && p0.below && p0.inView, JSON.stringify(p0));
  await addLine('بانادول'); const n1 = await lines(); const e1 = await snap(); const p1 = await place(); const s1 = await stripInfo(); M('one line: strip place', [n1, p1, s1 && s1.text]); await shotN('5-filled');
  atk(4, 'with an item: the strip is in the very same place (≤ 2px) and still shows the offers + points text', n1 >= 1 && same(p0, p1) && p1.inView && /عرض|عروض/.test(s1.text) && /نقطة|نقاط/.test(s1.text), JSON.stringify([p0, p1]));
  const d1 = delta(e0, e1); atk(4, 'no button / field / table header moved more than 2px between empty and with-item (nothing disappeared)', d1.max <= 2 && d1.missing.length === 0 && d1.n >= 5, JSON.stringify(d1));
  atk(4, 'the strip covers no button and no text (0 overlaps with any button of the screen), text 14px+', s1 && s1.btnOverlaps === 0 && s1.fs.every(x => x >= 14), JSON.stringify(s1));
  /* away and back */
  await page.locator('[data-page="products"]').first().click(); await sleep(1500); const away = await ev(`const h=document.getElementById('nxHome'); return !h||h.hidden||getComputedStyle(h).display==='none'`);
  await page.locator('[data-page="sale"]').first().click(); await sleep(1500); const p2 = await place(); const s2 = await stripInfo(); M('after going away and back', [away, p2]); await shotN('5-back');
  atk(4, 'after navigating away and back: hidden while away, and back in the same place with the same text', away && same(p1, p2) && s2 && s2.text === s1.text, JSON.stringify([away, p1, p2]));
  const e2 = await snap(); const d2 = delta(e1, e2); atk(4, 'after navigating away and back no control moved more than 2px', d2.max <= 2, JSON.stringify(d2));
  /* named customer: same place */
  await ev(`const c={id:'R75-C1',name:'منى فتحي',phone:'01012345678',tier:'جديد',points:0,visits:0,pastInvoices:[]}; window.novaCustomerPicker.attach(c); return 1`); await sleep(1800);
  const p3 = await place(); const s3 = await stripInfo(); M('named customer', [p3, s3 && s3.text]); await shotN('5-named');
  atk(4, 'named customer: same place, shows the points balance', same(p1, p3) && /نقاط/.test(s3.text) && s3.btnOverlaps === 0 && p3.inView, JSON.stringify([p1, p3]));
}
if (run(6)) { /* ---- 6: label sub-searches always show an explicit count, even zero ---- */
  await ensureStock(); await typeQ(''); await sleep(600);
  const chipN = async () => ev(`const n=document.querySelector('#nxX [data-xq=miss] [data-xn]'); return n?parseInt(String(n.textContent).replace(/[^\\d]/g,''),10):-1`);
  const base = await chipN(); const bl = await ev(`return {name:window.__nxIncList('name').length, zero:window.__nxIncList('zero').length, any:window.__nxIncList('any').length}`); M('baseline: chip + lists', [base, bl]);
  await home(); await menuOpen(); await page.locator('[data-inv-tool="novaItemLimits"]').click(); await sleep(1300); await approve('هاني'); await sleep(1800); await ev(`window.novaTools.open('novaShelfLabels'); return 1`); await sleep(1500);
  const S = '#novaShelfLabels .nsl-search-wrap input';
  const type = async q => { await page.locator(S).click(); await page.keyboard.press('Control+A'); await page.keyboard.press('Delete'); await page.keyboard.type(q, { delay: 35 }); await sleep(1000); return ev(`const r=document.querySelector('#novaShelfLabels .nsl-results, #novaShelfLabels .nsl-search-results')||document.querySelector('#novaShelfLabels [role=status]')?.parentElement; const c=document.getElementById('nslCount'); return {head:c?c.innerText.replace(/\\s+/g,' ').trim():'', box:r?r.innerText.replace(/\\s+/g,' ').trim().slice(0,200):'', btns:[...document.querySelectorAll('#novaShelfLabels .nsl-result-btn')].map(b=>b.innerText.trim())}`); };
  const hn = h => { const m = /^(\d+)\s*صنف/.exec(h || ''); return m ? +m[1] : -1; };
  const z0 = await type('بسعر صفر'); const z1 = await type('0.00'); const z2 = await type('صفر'); M('zero-price queries at the real catalogue state (' + bl.zero + ' items)', [z0, z1, z2]); await shotN('6-zero-count');
  if (bl.zero === 0) {
    atk(5, 'no zero-price items: «بسعر صفر» says «0 صنف بسعر بيع صفر» explicitly (never the generic «ما لقيناش»)', /^0 صنف بسعر/.test(z0.head) && !/ما لقيناش|مش لاقي/.test(z0.box), JSON.stringify(z0));
    atk(5, '«0.00» and «صفر» say the same explicit zero count', /^0 صنف بسعر/.test(z1.head) && /^0 صنف بسعر/.test(z2.head), JSON.stringify([z1, z2]));
  } else {
    atk(5, 'zero-price items exist: the header count equals the list', hn(z0.head) === bl.zero, JSON.stringify([z0.head, bl]));
  }
  /* force zero zero-price: all existing zero items counted -> temporarily none */
  await ev(`const P=window.NOVA_DEMO.products; window.__r75z=P.filter(p=>!(Number(p.price)>0)).map(p=>[p,p.price]); window.__r75z.forEach(([p])=>{p.price=1;}); return window.__r75z.length`);
  const zn = await type('بسعر صفر'); const nn = await type('بدون اسم'); M('forced zero-price = 0', [zn]); await shotN('6-explicit-zero');
  atk(5, 'with NO zero-price item the header is the explicit «0 صنف بسعر بيع صفر» and the box says nothing is wrong, not «ما لقيناش»', /^0 صنف بسعر/.test(zn.head) && !/ما لقيناش/.test(zn.box), JSON.stringify(zn));
  await ev(`window.__r75z.forEach(([p,v])=>{p.price=v;}); return 1`);
  await ev(`const P=window.NOVA_DEMO.products; P.push({id:'R75-ZP',barcode:'6229900760011',name:'صنف سعره صفر R75',price:0,pack:'علبة',custom:true}); return P.length`);
  const z3 = await type('بسعر صفر'); M('after one zero-price item', z3);
  atk(5, 'after adding one zero-price item the header is «1 صنف بسعر بيع صفر» and the row is listed', hn(z3.head) === 1 && z3.btns.length === 1 && /سعر 0\.00/.test(z3.btns[0]), JSON.stringify(z3));
  const ms = await type('ناقص'); const bn = await type('بدون اسم'); M('«ناقص» / «بدون اسم»', [ms.head, bn.head]);
  atk(5, '«بدون اسم» = names only (the zero-price item is NOT in it) and «ناقص» sums everything incl. the zero-price one; the stock chip equals the sum', hn(bn.head) === bl.name && hn(ms.head) === bl.any + 1 && !bn.btns.some(x => /R75/.test(x)) && ms.btns.some(x => /R75/.test(x)), JSON.stringify([bn.head, ms.head, bl]));
  atk(5, 'every list-type header carries its own count line (number first)', [z3.head, ms.head, bn.head].every(h => /^\d+\s*صنف/.test(h)), JSON.stringify([z3.head, ms.head, bn.head]));
  await ev(`window.novaShelfLabels.clear(); const P=window.NOVA_DEMO.products; const i=P.findIndex(p=>p.id==='R75-ZP'); if(i>=0)P.splice(i,1); return 1`);
}
if (run(7)) { /* ---- 7: labels page full width; strength stays in the name; ج.م never wraps; alt prices with ج.م ---- */
  const openLabels = async () => { await home(); await menuOpen(); await page.locator('[data-inv-tool="novaItemLimits"]').click(); await sleep(1300); await approve('هاني'); await sleep(1800); await ev(`window.novaTools.open('novaShelfLabels'); return 1`); await sleep(1500); };
  await openLabels();
  const wd = await ev(`const s=document.getElementById('novaShelfLabels'); const r=s.getBoundingClientRect(); const v=document.getElementById('novaPageView').getBoundingClientRect(); return {sec:[Math.round(r.left),Math.round(r.width)], view:[Math.round(v.left),Math.round(v.width)], vw:innerWidth, cs:getComputedStyle(s).maxWidth}`);
  M('labels page width', wd); await shotN('7-labels-width');
  atk(6, 'labels page fills the screen width (section ≥ 93% of the viewport, no 1210/1240px card, no max-width) like the orders screen', wd.sec[1] >= wd.vw * 0.93 && wd.cs === 'none', JSON.stringify(wd));
  await page.locator('#novaShelfLabels .nsl-size-btn[data-size="small"]').click(); await sleep(500);
  await ev(`const P=window.NOVA_DEMO.products; P.push({id:'R75-PR',barcode:'6229900770011',name:'صنف غالي جدًا للاختبار R75',price:12850.5,pack:'علبة',custom:true}); return 1`);
  await page.locator('#novaShelfLabels .nsl-search-wrap input').click(); await page.keyboard.type('6229900770011', { delay: 35 }); await sleep(900);
  await page.locator('#novaShelfLabels .nsl-result-btn').first().click(); await sleep(400); await page.locator('#novaShelfLabels .nsl-form button').click(); await sleep(1800);
  const pv = await ev(`const f=document.querySelector('#nslPrev iframe'); const dd=f&&f.contentDocument; const pr=dd&&dd.querySelector('.nsl-price'); const lb=dd&&dd.querySelector('.nsl-label'); if(!pr) return null; const r=pr.getBoundingClientRect(); const lr=lb.getBoundingClientRect(); const cs=dd.defaultView.getComputedStyle(pr); return {txt:pr.textContent, ws:cs.whiteSpace, h:Math.round(r.height*10)/10, lineH:parseFloat(cs.fontSize)*1.2, inside:r.right<=lr.right+0.5&&r.left>=lr.left-0.5}`);
  M('small label price', pv); await shotN('7-small-label');
  atk(6, 'small label: «12850.50 ج.م» stays on ONE line (white-space:nowrap, one line high) and inside the label', pv && /ج\.م/.test(pv.txt) && pv.ws === 'nowrap' && pv.h <= pv.lineH * 1.6 && pv.inside, JSON.stringify(pv));
  const qrow = await ev(`const t=document.querySelector('#novaShelfLabels .nsl-queue tbody tr, #novaShelfLabels table tbody tr'); if(!t) return null; const c=[...t.cells].find(x=>/ج\\.م/.test(x.textContent)); if(!c) return null; const r=c.getBoundingClientRect(); return {txt:c.textContent, ws:getComputedStyle(c).whiteSpace, h:Math.round(r.height)}`);
  M('queue price cell', qrow);
  atk(6, 'queue table price cell also never wraps', qrow && qrow.ws === 'nowrap' && /ج\.م/.test(qrow.txt), JSON.stringify(qrow));
  await ev(`window.novaShelfLabels.clear(); const P=window.NOVA_DEMO.products; const i=P.findIndex(p=>p.id==='R75-PR'); if(i>=0)P.splice(i,1); return 1`);
  /* stock price column */
  await ev(`const P=window.NOVA_DEMO.products; P.push({id:'R75-PR2',barcode:'6229900770022',name:'صنف غالي جدًا للاختبار R75 كبسولات',price:12850.5,pack:'علبة',custom:true}); return 1`);
  await goStock('هاني'); await ensureStock(); await typeQ('R75'); await sleep(900); await shotN('7-stock-price');
  const sp = await ev(`const tr=document.querySelector('table tbody tr'); const c=[...tr.cells].find(x=>/ج\\.م/.test(x.textContent)); const cs=getComputedStyle(c); const rg=document.createRange(); rg.selectNodeContents(c); const tops=new Set([...rg.getClientRects()].filter(x=>x.width>0).map(x=>Math.round(x.top/4))); return {txt:c.innerText.trim(), ws:cs.whiteSpace, lines:tops.size, w:Math.round(c.getBoundingClientRect().width)}`);
  M('stock price cell', sp);
  atk(6, 'stock price column: «12,850.50 ج.م» on one line (nowrap, 1 line)', sp && sp.ws === 'nowrap' && sp.lines <= 1, JSON.stringify(sp));
  await typeQ('');
  await ev(`const P=window.NOVA_DEMO.products; const i=P.findIndex(p=>p.id==='R75-PR2'); if(i>=0)P.splice(i,1); return 1`);
  /* strength stays inside the name, original word order, no separate badge */
  await toSale();
  await page.locator('#mainSearchInput').click(); await page.keyboard.press('Control+A'); await page.keyboard.press('Delete'); await page.keyboard.type('ميدول', { delay: 40 }); await sleep(1700);
  const st = await ev(`const r=document.querySelector('#suggestionsBox .suggestion-item'); const n=r.querySelector('.sugg-primary'); const rr=n.getBoundingClientRect(); return {badge:!!r.querySelector('.nx-str'), txt:(n.querySelector('.nx-nm')||n).textContent.replace(/\\s+/g,' ').trim(), cut:n.scrollWidth>n.clientWidth+1, row:Math.round(r.getBoundingClientRect().width)}`);
  M('sale row: name with strength', st); await shotN('7-sale-name');
  atk(6, 'sale row: the strength is INSIDE the name in its original order («ميدول 500 مجم 20 قرص (عرض)»), no separate badge, nothing cut', !st.badge && st.txt === 'ميدول 500 مجم 20 قرص (عرض)' && !st.cut, JSON.stringify(st));
  await page.keyboard.press('Control+A'); await page.keyboard.press('Delete'); await page.keyboard.press('Escape'); await sleep(400);
}
if (run(8)) { /* ---- 8: orders / receiving use the width, empty receiving has real actions; supplier icon + approval badge ---- */
  await ensureStock(); await typeQ('');
  await ev(`const P=window.NOVA_DEMO.products.filter(p=>p&&typeof window.novaStockNow==='function'&&isFinite(Number(window.novaStockNow(p)))&&Number(window.novaStockNow(p))>0).slice(0,6); P.forEach(p=>{ window.novaItemLimits.set(window.novaStock.keyOf(p),{min:5000,max:6000}); }); return P.length`);
  await routePur(); await page.locator('#novaPurchasesNav').click(); await sleep(4500);
  if (await page.locator('#novaSaUser').isVisible().catch(() => false)) { await approve('هاني'); await sleep(3500); }
  const badge = async tag => page.evaluate(() => {
    const c = document.getElementById('nxScopeChip'); if (!c) return { none: true };
    const r = c.getBoundingClientRect(), keep = c.style.pointerEvents; c.style.pointerEvents = 'none';
    const busy = e => { if (!e || e === document.body || e === document.documentElement) return false; if (e.closest('button,a,input,select,textarea,summary,label,[role=button],[role=tab]')) return true; for (let n = e.firstChild; n; n = n.nextSibling) if (n.nodeType === 3 && n.nodeValue.trim()) return true; return false; };
    const deep = (doc, x, y, d) => { let e = null; try { e = doc.elementFromPoint(x, y); } catch (er) { return null; } if (!e) return null; if (e.tagName === 'IFRAME' && d < 3) { try { const q = e.getBoundingClientRect(), dd = e.contentDocument; if (dd) { const h = deep(dd, x - q.left, y - q.top, d + 1); return h || e; } } catch (er) {} } return e; };
    let hits = 0, tot = 0, what = []; for (let x = r.left + 2; x <= r.right - 2; x += 10) for (let y = r.top + 2; y <= r.bottom - 2; y += 8) { tot++; const e = deep(document, x, y, 0); if (busy(e)) { hits++; if (what.length < 3) what.push((e.id || e.className || e.tagName) + ':' + (e.innerText || '').slice(0, 20)); } }
    c.style.pointerEvents = keep; return { rect: [Math.round(r.left), Math.round(r.top), Math.round(r.width), Math.round(r.height)], hits, tot, what, vw: innerWidth, vh: innerHeight, inside: r.left >= 0 && r.top >= 0 && r.right <= innerWidth && r.bottom <= innerHeight };
  });
  const geo = (f, sel) => f.evaluate(s => { const e = document.querySelector(s); if (!e) return null; const r = e.getBoundingClientRect(); return { left: Math.round(r.left), right: Math.round(innerWidth - r.right), width: Math.round(r.width), vw: innerWidth }; }, sel);
  const fp = purFrame();
  const chipRect = async () => ev(`const c=document.getElementById('nxScopeChip'); if(!c) return null; const r=c.getBoundingClientRect(); const f=document.getElementById('novaPurFrame'); const fr=f?f.getBoundingClientRect():null; return {r:[Math.round(r.left),Math.round(r.top),Math.round(r.width),Math.round(r.height)], frameBottom:fr?Math.round(fr.bottom):null, vh:innerHeight}`);
  await sleep(1200); const b1 = await badge(); const c1 = await chipRect(); M('approval badge on orders', [b1, c1]); await shotN('8-badge-orders');
  atk(7, 'orders tab: the approval badge covers no button, field or text and is fully inside the screen', b1 && !b1.none && b1.hits === 0 && b1.inside, JSON.stringify(b1));
  await fp.evaluate(() => document.getElementById('tabReceive').click()); await sleep(5000); const b2 = await badge(); const c2 = await chipRect(); M('approval badge on receiving', [b2, c2]); await shotN('8-badge-receiving');
  await fp.evaluate(() => document.getElementById('tabHistory').click()); await sleep(2500); const b3 = await badge(); const c3 = await chipRect(); M('approval badge on history', [b3, c3]); await shotN('8-badge-history');
  atk(7, 'receiving and history: the badge covers nothing either (0 hits)', b2 && b3 && b2.hits === 0 && b3.hits === 0, JSON.stringify([b2, b3]));
  const sameP = (a, b) => a && b && a.r.every((v, i) => Math.abs(v - b.r[i]) <= 1);
  atk(7, 'ONE fixed declared place: the badge rectangle is identical (±1px) on orders, receiving and history — it does not hop between corners', sameP(c1, c2) && sameP(c2, c3), JSON.stringify([c1, c2, c3]));
  atk(7, 'the place is the reserved bottom-left band: the badge sits entirely BELOW the page frame (frame ends above it) — nothing can be under it', c1 && c1.frameBottom !== null && c1.r[1] >= c1.frameBottom - 1 && c1.r[0] <= 30, JSON.stringify(c1));
  /* empty receiving: waiting-orders list has clear actions */
  await fp.evaluate(() => document.getElementById('tabReceive').click()); await sleep(2500);
  const rcv = page.frames().find(f => /embed=receiving/.test(f.url()));
  await rcv.locator('[data-rcv-e=po]').click(); await sleep(900); await shotN('8-receiving-popup');
  const pp = await rcv.evaluate(() => { const p = document.querySelector('.rcv-pos-pop'); if (!p || p.hidden) return null; const bs = [...p.querySelectorAll('[data-rcv-e]')].map(b => { const q = b.getBoundingClientRect(); return [b.dataset.rcvE, b.innerText.trim(), Math.round(q.height)]; }); return { text: p.innerText.replace(/\s+/g, ' ').slice(0, 140), btns: bs }; });
  M('waiting-orders list when empty', pp);
  atk(7, 'empty «طلبيات مستنية» list is not a dead end: «إنشاء طلبية» and «استلام فاتورة بدون طلبية» are real buttons (≥ 40px)', pp && pp.btns.length === 2 && pp.btns.every(b => b[2] >= 40) && /إنشاء طلبية/.test(pp.btns[0][1]) && /بدون طلبية/.test(pp.btns[1][1]), JSON.stringify(pp));
  await rcv.locator('[data-rcv-e=mk]').click(); await sleep(1200);
  const tabNow = await fp.evaluate(() => { const t = document.querySelector('[role=tab][aria-selected=true]'); return t && t.id; }); M('after «إنشاء طلبية»', tabNow);
  atk(7, '«إنشاء طلبية» takes you to the orders (طلب) tab', tabNow === 'tabNeeds', String(tabNow));
  await fp.evaluate(() => document.getElementById('tabReceive').click()); await sleep(2500);
  const rcv2 = page.frames().find(f => /embed=receiving/.test(f.url())); await rcv2.locator('[data-rcv-e=po]').click(); await sleep(700); await rcv2.locator('.rcv-pos-pop [data-rcv-e=scan]').click(); await sleep(700);
  const foc = await rcv2.evaluate(() => ({ a: document.activeElement && document.activeElement.id, popHidden: document.querySelector('.rcv-pos-pop').hidden })); M('after «استلام بدون طلبية»', foc);
  atk(7, '«استلام فاتورة بدون طلبية» closes the list and puts the cursor in the scan field', foc.a === 'rcvScan' && foc.popHidden, JSON.stringify(foc));
}
if (run(9)) { /* ---- 8b: sale substitutes panel: not covered by the toast, not buried under the list ---- */
  await ensureStock(); await typeQ(''); await sleep(500);
  await ev(`const P=window.NOVA_DEMO.products, S=window.novaStock; const mk=(id,bc,name,price,qty,gen,str)=>{ const p={id,barcode:bc,name,price,pack:'علبة',generic:gen,custom:true}; if(str) p.strength=str; P.push(p); if(qty>0){ const k=S.keyOf(p); S.addLot({key:k,name:p.name,lot:'L'+id,expiry:new Date(Date.now()+400*864e5).toISOString().slice(0,10),qty,cost:5}); } return p; };
    mk('R75-F','6229900750000','دواء فوكس R75 500 مجم',20,0,'Zolmitrex','500 مجم'); mk('R75-A','6229900750001','دواء مكافئ R75 500 مجم',18,6,'Zolmitrex','500 مجم'); mk('R75-B','6229900750002','دواء قوي R75 1000 مجم',30,4,'Zolmitrex','1000 مجم'); mk('R75-C','6229900750003','دواء مركب R75 500 مجم',35,5,'Zolmitrex + Caffeine','500 مجم'); return P.length`);
  await typeQ('x'); await typeQ(''); await sleep(800);
  await page.locator('[data-page="sale"]').first().click(); await sleep(1500);
  await page.locator('#mainSearchInput').click(); await page.keyboard.press('Control+A'); await page.keyboard.press('Delete'); await page.keyboard.type('دواء فوكس R75', { delay: 30 }); await sleep(1500);
  await ev(`const b=document.getElementById('suggestionsBox'); const a=b&&b.querySelector('.nx-ra[data-ra=subs]'); if(a) a.click(); return 1`); await sleep(2300);
  const g = await ev(`const b=document.getElementById('suggestionsBox'); const br=b.getBoundingClientRect(); const h=b.querySelector('.nx-gh-sub'); const hr=h?h.getBoundingClientRect():null; const rows=[...b.querySelectorAll('.nx-gh-sub ~ .suggestion-item')]; const r0=rows[0]?rows[0].getBoundingClientRect():null; const t=document.getElementById('toastContainer'); const tr=t?t.getBoundingClientRect():null; const toasts=[...document.querySelectorAll('#toastContainer .toast')].map(x=>x.innerText.replace(/\\s+/g,' ').slice(0,60)); const inter=tr&&tr.width>0&&tr.height>0?Math.max(0,Math.min(br.right,tr.right)-Math.max(br.left,tr.left))*Math.max(0,Math.min(br.bottom,tr.bottom)-Math.max(br.top,tr.top)):0; return {box:[Math.round(br.left),Math.round(br.top),Math.round(br.right),Math.round(br.bottom)], head:hr&&[Math.round(hr.top),Math.round(hr.bottom)], row0:r0&&[Math.round(r0.top),Math.round(r0.bottom)], toast:tr&&[Math.round(tr.left),Math.round(tr.top),Math.round(tr.right),Math.round(tr.bottom)], toasts, inter:Math.round(inter), rows:rows.length, vh:innerHeight}`);
  M('substitutes panel vs toast', g); await shotN('8b-subs-toast');
  atk(7, 'a toast was shown for the out-of-stock row (the test is real)', g.toasts.length >= 1, JSON.stringify(g.toasts));
  atk(7, 'the toast overlaps the search list by 0px² (it sits in the free strip beside it, never over the substitutes)', g.inter === 0, JSON.stringify(g));
  atk(7, 'the substitutes heading is visible inside the list and the FIRST substitute row is fully visible (not buried under the main results)', g.head && g.row0 && g.head[0] >= g.box[1] - 1 && g.row0[1] <= g.box[3] + 1 && g.row0[0] >= g.head[1] - 2, JSON.stringify(g));
  atk(7, 'at least 3 substitute rows are in the list (the panel is not empty)', g.rows >= 3, String(g.rows));
  await page.keyboard.press('Control+A'); await page.keyboard.press('Delete'); await page.keyboard.press('Escape'); await sleep(500);
  await ev(`const P=window.NOVA_DEMO.products; for(let i=P.length-1;i>=0;i--) if(/^R75-[A-F]$/.test(P[i].id)) P.splice(i,1); return P.length`);
}
console.log('console errors:', JSON.stringify(errors.slice(0, 3)));
const bad = A.flat().filter(x => !x).length; console.log(bad ? `FAIL ${bad}` : 'ALL PASS ' + A.flat().length); await browser.close(); process.exit(bad ? 1 : 0);
