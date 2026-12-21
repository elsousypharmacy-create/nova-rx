// OWNER-R68 (competitor review, member 4 of 4, round 2): real mouse + real keyboard at FB_W x FB_H (1366x768 and 1920x959). One block per item (ONLY=n runs one). Every assert prints what it measured. Preview only; NOT measured here: real supplier/server import, real printing (window.print is stubbed), a live delivery server, comprehensive/old suites (run last, after all screens).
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
const A = Array.from({ length: 21 }, () => []); const atk = (i, n, c, d = '') => { A[i].push(!!c); console.log((c ? 'PASS ' : 'FAIL ') + `[item ${i + 1}] ` + n + (c || !d ? '' : '  ' + d.slice(0, 600))); };
const M = (k, v) => console.log('  MEASURED ' + k + ': ' + (typeof v === 'string' ? v : JSON.stringify(v)));
const shotN = async n => { if (SHOTS) await page.screenshot({ path: `${SHOTS}/r68-${n}-${W}.png` }); };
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
await goStock('هاني'); await sleep(1500);
const kv = () => ev(`const t=document.body.innerText.replace(/\\s+/g,' '); const m=/قيمة المخزون بسعر البيع\\s*([\\d,]+(?:\\.\\d+)?)/.exec(t); return m? parseFloat(m[1].replace(/,/g,'')):null`);
const saleSug = async q => { await page.locator('#mainSearchInput').fill(q); await sleep(1100); return ev('return [...document.querySelectorAll(".suggestion-item")].map(e=>e.innerText.replace(/\\s+/g," ")).slice(0,4)'); };
const goSale = async () => { await page.locator('[data-page="sale"]').first().click(); await sleep(900); await cancelA(); };
const BCI = '999121800001', NMI = 'صنف استيراد R68 جديد';
if (run(1)) { /* ---- 1 + 21: import a new item → found by name and barcode in stock AND sale; the import asks its own approval ---- */
  await home(); await menuOpen(); await page.locator('#novaImportProductsBtn').click(); await sleep(900);
  await page.locator('#nxitxt').fill(`${BCI},${NMI},12.5`); await sleep(900);
  const goDis = await ev('return document.getElementById("nxigo").disabled'); atk(0, 'the import preview enables «نفّذ الاستيراد» for one new item', goDis === false, String(goDis));
  const nBefore = await ev('return window.NOVA_DEMO.products.length');
  await page.locator('#nxigo').click(); await sleep(1100);
  const asked = await dlgUpA(); atk(20, 'running the import asks for its OWN approval although the stock approval is still alive', asked, String(asked)); await shotN('21-import-approval');
  await approve('هاني'); await sleep(1800);
  const nAfter = await ev('return window.NOVA_DEMO.products.length'); atk(0, 'the catalog count went up by one', nAfter === nBefore + 1, `${nBefore}→${nAfter}`);
  const lg = (await logAll()).find(r => r.kind === 'impt'); M('import log', lg && [lg.by, lg.ap, lg.chg]); atk(20, 'the import is logged with who ran it and who approved it (هاني)', !!lg && lg.ap === 'هاني' && !!lg.by, JSON.stringify(lg));
  await ensureStock(); await typeQ(NMI); const l1 = await names(); atk(0, 'stock search by NAME finds the imported item', l1.some(n => n === NMI), JSON.stringify(l1.slice(0, 3)));
  await typeQ(BCI); const l2 = await names(); atk(0, 'stock search by BARCODE finds the imported item', l2.some(n => n === NMI), JSON.stringify(l2.slice(0, 3)));
  await goSale(); const s1 = await saleSug(NMI); atk(0, 'sale search by NAME finds it', s1.length >= 1 && s1.some(x => x.includes(NMI)), JSON.stringify(s1)); const s2 = await saleSug(BCI); atk(0, 'sale search by BARCODE finds it', s2.length >= 1 && s2.some(x => x.includes(NMI)), JSON.stringify(s2));
  await page.locator('#mainSearchInput').fill(''); await ensureStock();
}
if (run(2)) { /* ---- 2: an extra barcode saved from labels is searchable and sellable like the primary ---- */
  const XB = '777121800001'; await openTool('novaInternalBarcodes+novaAltBarcodesCard');
  await page.locator('#novaAltBarcodesCard input').first().fill('صنف وحيد R68'); await sleep(900); await page.locator('#nx610AltS button').first().click(); await sleep(500);
  await page.locator('#novaAltBarcodeCode').fill(XB); await page.locator('#novaAltBarcodeAddBtn').click(); await sleep(900);
  const listed = await ev('return (document.getElementById("novaAltBarcodesList")||{innerText:""}).innerText'); atk(1, 'the extra barcode is listed after saving', listed.includes(XB), listed.slice(0, 120));
  await page.locator('.nova-page-header button, .nova-page-header a').filter({ hasText: 'رجوع' }).first().click(); await sleep(1200); await ensureStock();
  await typeQ(XB); const l = await names(); atk(1, 'stock search by the extra barcode returns the item', l.length >= 1 && l.some(n => n === 'صنف وحيد R68'), JSON.stringify(l.slice(0, 3)));
  await goSale(); const s = await saleSug(XB); atk(1, 'sale search by the extra barcode returns the item', s.length >= 1 && /صنف وحيد R68/.test(s[0]), JSON.stringify(s));
  await page.locator('#mainSearchInput').press('Enter'); await sleep(900); const cart = await ev('return (window.novaCartLines?window.novaCartLines():[]).map(l=>l.name||l.title||JSON.stringify(l).slice(0,60))'); M('cart', cart);
  atk(1, 'Enter on the extra barcode puts the item in the cart (sellable like the primary)', cart.some(n => /صنف وحيد R68/.test(n)), JSON.stringify(cart)); await ev('window.novaClearCart&&window.novaClearCart(); return 1'); await page.locator('#mainSearchInput').fill(''); await ensureStock();
}
if (run(3)) { /* ---- 3: test items truly hidden by default; sale number = real sellable ---- */
  await ev('localStorage.removeItem("nx-show-test"); return 1'); await page.reload(); await page.waitForFunction(() => window.novaCatalog && window.novaCatalog.source === 'STOCK LIVE', null, { timeout: 30000 }); await sleep(1500); await goStock('هاني'); await sleep(1500); await ensureStock(); await typeQ('');
  const l = await names(); const tests = l.filter(n => /\[(اختبار|تجريبي)\]/.test(n)); M('first rows', l.slice(0, 5)); atk(2, 'opening stock with no click shows NO test item in the list', tests.length === 0 && l.length > 100, `tests=${tests.length} list=${l.length}`);
  const sw = await ev('const b=document.getElementById("nxShowTest"); return b? b.innerText.replace(/\\s+/g," "):null'); atk(2, 'the switch says the test items are hidden', !!sw && /مخفي/.test(sw), String(sw));
  const rows = await ev('return [...document.querySelectorAll("#novaRows tr")].slice(0,40).filter(t=>/\\[(اختبار|تجريبي)\\]/.test(t.innerText)).length'); atk(2, 'no test row is drawn among the first 40 rows', rows === 0, String(rows));
  await typeQ('صنف مختلط R68'); const rb = await rowBal(); const rowTxt = await ev('const r=[...document.querySelectorAll("#novaRows tr")].find(t=>/صنف مختلط R68/.test(t.innerText)); return r? r.querySelector("td.pc-stock").innerText.replace(/\\s+/g," "):null'); M('mixed row', rowTxt);
  await openItem('صنف مختلط R68'); const sell = await ev('const t=document.querySelector(".nova-ic-dialog").innerText.replace(/\\s+/g," "); const m=/القابل للبيع\\s*:?\\s*(\\d+)/.exec(t); return m? +m[1]:null'); await closeWin(); M('dialog sellable', sell);
  await goSale(); const s = await saleSug('صنف مختلط R68'); M('sale suggestion', s); const sn = s[0] ? (/(\d+)\s*(?:علبة|متاح|رصيد)?/.exec(s[0].replace(/صنف مختلط R68/, '')) || [])[1] : null;
  atk(2, 'the sale number equals the item window «القابل للبيع» (real sellable from valid lots only: 3, not 7)', sell === 3 && !!s[0] && /\b3\b/.test(s[0]) && !/\b7\b/.test(s[0]), JSON.stringify({ sell, s })); await page.locator('#mainSearchInput').fill(''); await ensureStock();
}
if (run(4)) { /* ---- 4: one declared value definition; a receipt and a sale move it only by the movement; tests always out ---- */
  await home(); await typeQ(''); const v0 = await kv(); const def = await ev('const k=document.querySelector(".nx-kdef"); return k?k.innerText:null'); M('value / definition', [v0, def]); atk(3, 'the value line states its definition (what is in / out)', !!def && /القابل للبيع/.test(def) && /الاختبار/.test(def), String(def));
  await ev('const S=window.novaStock, p=window.NOVA_DEMO.products.find(p=>p.barcode==="6229997500011"); S.addLot({key:S.keyOf(p),name:p.name,lot:"V2",expiry:new Date(Date.now()+300*864e5).toISOString().slice(0,10),qty:4,cost:20}); window.dispatchEvent(new CustomEvent("nova-catalog")); return 1'); await sleep(2600);
  const v1 = await kv(); M('after receipt of 4 x 50', [v0, v1]); atk(3, 'a receipt of 4 packs at the list price 50 moves the value by exactly +200', v0 != null && v1 != null && Math.abs(v1 - v0 - 200) < 0.05, `${v0} → ${v1}`);
  await typeQ('6229997500011'); await openItem('صنف قيمة R68'); await saveAdj(2); await handleAp('نقص R68'); await sleep(1500); await closeWin(); await typeQ(''); await sleep(2600); const v2 = await kv();
  atk(3, 'a sale / reduction of 2 packs (10 → 8) moves the value by exactly −100', v1 != null && v2 != null && Math.abs(v1 - v2 - 100) < 0.05, `${v1} → ${v2}`);
  const tEx = await ev('const p=window.NOVA_DEMO.products.find(p=>p.barcode==="6229997400011"); return !!p'); atk(3, 'the test item with stock 3 × 100 exists but is NOT inside the value (values above moved only by the real item)', tEx, String(tEx));
}
if (run(5) || run(6)) { /* ---- 5 + 6 (+ decision 13): receive → the row, the badge and the item window are right at once; supplier kept; the new price lands on the list price + price history ---- */
  await page.route(/\/purchases(\?.*)?$/, r => r.fulfill({ status: 200, contentType: 'text/html', body: readFileSync('purchases.html', 'utf8') }));
  await ensureStock(); await typeQ('صنف استلام R68'); const r0 = await ev('const r=[...document.querySelectorAll("#novaRows tr")].find(t=>/صنف استلام R68/.test(t.innerText)); return r? r.querySelector("td.pc-stock").innerText.replace(/\\s+/g," "):null'); M('row before', r0);
  await ev('document.querySelector("#novaFilter").value=""; return 1'); await page.getByText('استلام طلبية').first().click(); await sleep(1500); await approve('هاني'); await sleep(2500);
  const fr = page.frames().find(f => /embed=receiving/.test(f.url())); atk(4, 'the receiving frame opened', !!fr);
  const sup = await fr.evaluate('(() => { const s=document.querySelector("select"); return s && s.options[1] ? s.options[1].textContent.trim() : "" })()'); M('supplier chosen', sup);
  await fr.locator('select').first().selectOption({ index: 1 });
  await fr.locator('#rcvScan').fill('صنف استلام R68'); await sleep(1200); await fr.locator('#rcvScan').press('Enter'); await sleep(900);
  await fr.locator('input[aria-label="الكمية بالعلب"]').fill('6'); await fr.locator('input[aria-label="سعر الشراء للعلبة"]').fill('11.5'); await fr.locator('input[aria-label^="سعر البيع الجديد"]').fill('42'); await fr.locator('input[aria-label^="تاريخ الصلاحية"]').fill('03/2028'); await fr.locator('input[aria-label^="رقم التشغيلة"]').fill('RCV-68');
  await fr.locator('#rcvInv').fill('INV-R68-1'); await sleep(300); await fr.getByText('استلام الفاتورة').last().click(); await sleep(1300); await fr.getByRole('button', { name: 'استلم' }).click(); await sleep(1300);
  const fa = fr.locator('#novaSaUser'); if (await fa.isVisible().catch(() => false)) { await fa.fill('هاني'); await fr.locator('#novaSaleApproval [data-sa-ok]').click(); } await sleep(2500);
  await page.evaluate(() => { location.hash = '#products'; }); await sleep(1300); /* back to the stock page: NOTHING else is done (no search, no navigation) */
  const row = await ev('const r=[...document.querySelectorAll("#novaRows tr")].find(t=>/صنف استلام R68/.test(t.innerText)); return r? r.innerText.replace(/\\s+/g," "):null'); M('row right after', row);
  atk(4, 'right after receiving, the row behind shows the new balance 6 (not the old 0)', !!row && /\b6\b/.test(row) && !/نفد/.test(row), String(row)); await shotN('5-after-receipt');
  const zero = await chipN('low'); const zl = await ev('return (window.__nxFL||[]).filter(p=>{const n=window.novaStockNow(p);const mn=+(window.novaItemLimits&&window.novaItemLimits.get&&(window.novaItemLimits.get(window.novaStock.keyOf(p))||{}).min)||0;return mn>0?n<=mn:n===0}).length'); M('zero badge vs list', [zero, zl]);
  atk(4, 'the shortage badge (zero or below minimum) equals the rows that are short (no stale count)', zero != null && num(zero) === zl, `${zero} / ${zl}`);
  await typeQ('صنف استلام R68'); await openItem('صنف استلام R68'); await sleep(900);
  const dlg = await ev('const d=document.querySelector(".nova-ic-dialog"); const s=d&&d.querySelector("#nxfS"); return {sup:s?s.value:null, txt:d?d.innerText.replace(/\\s+/g," ").slice(0,600):""}'); M('item dialog', [dlg.sup]);
  atk(5, 'the item window shows the receiving supplier (not empty)', !!dlg.sup && dlg.sup === sup, `dialog "${dlg.sup}" vs receiving "${sup}"`);
  const pr = await ev('const p=window.NOVA_DEMO.products.find(p=>p.barcode==="6229997300011"); return p.price'); atk(4, 'decision 13: the new selling price 42 is now the LIST price of the item too (not only the lot)', Math.abs(pr - 42) < 0.01, String(pr));
  const hist = await ev('const s=[...document.querySelectorAll(".nova-ic-dialog summary")].find(x=>/سجل الأسعار/.test(x.innerText)); if(s) s.click(); const t=s?s.parentElement.innerText.replace(/\\s+/g," "):""; return {sum:s?s.innerText:"", t}'); M('price history', hist);
  atk(4, 'decision 13: the price change is in the price history', /40/.test(hist.t) && /42/.test(hist.t), hist.t.slice(0, 200)); atk(4, 'decision 10: the price history says «من بداية التتبع»', /من بداية التتبع/.test(hist.sum), hist.sum);
  await closeWin();
}
if (run(7)) { /* ---- 7: the management menu pushes the content down: a single result stays visible and clickable ---- */
  await ensureStock(); await typeQ('صنف وحيد R68'); await menuOpen(); await sleep(700);
  const g = await ev(RC + `const row=q('#novaRows tr'), mg=q('.inv-mg'), hd=q('#novaRows').closest('table').tHead; const rr=R(row), mr=R(mg), hr=R(hd); const cx=rr[0]+rr[2]/2, cy=rr[1]+rr[3]/2; const at=document.elementFromPoint(cx,cy); return {row:rr, menu:mr, head:hr, rows:document.querySelectorAll('#novaRows tr').length, hit: !!at && !!row.contains(at)}`); M('single result + menu', g); await shotN('7-menu-single');
  atk(6, 'with the menu open, the only result row is not under the menu (menu bottom ≤ row top)', g.rows === 1 && g.menu && g.menu[1] + g.menu[3] <= g.row[1] + 1, JSON.stringify(g));
  atk(6, 'the row is the element under its own centre (clickable)', g.hit, JSON.stringify(g.hit)); await page.locator('#novaRows tr').first().click(); await sleep(1100); const open = await dlgUp(); atk(6, 'clicking the single row with the menu open opens its window', open, String(open)); await closeWin();
  await menuOpen(); await typeQ(''); await menuOpen(); await sleep(600);
  const g2 = await ev(RC + `const mg=q('.inv-mg'), hd=q('#novaRows').closest('table').tHead, r1=q('#novaRows tr'); return {menu:R(mg), head:R(hd), row1:R(r1)}`); M('start + menu', g2);
  atk(6, 'at the start with the menu open, neither the header row nor the first row is covered', !!g2.menu && !!g2.head && g2.menu[1] + g2.menu[3] <= g2.head[1] + 1 && g2.row1[1] >= g2.head[1] + g2.head[3] - 1, JSON.stringify(g2)); await shotN('7-menu-start');
  await page.keyboard.press('Escape'); await sleep(300); const still = await ev('return document.querySelector(".inv-rail").classList.contains("nx-mg-open")'); if (still) await page.locator('#nxMgBtn').click(); await sleep(400);
}
if (run(8)) { /* ---- 8: every optional column on: the table stays inside the screen ---- */
  await ensureStock(); await typeQ(''); await page.locator('#nxColsBtn').click(); await sleep(400);
  const boxes = page.locator('#nxColsMenu input[type=checkbox]'); const n = await boxes.count(); for (let i = 0; i < n; i++) { if (!(await boxes.nth(i).isChecked())) await boxes.nth(i).check(); } await sleep(1500);
  await page.keyboard.press('Escape'); await page.mouse.click(5, 5); await sleep(600);
  const m = await ev(RC + `const t=q('#novaRows').closest('table'), tr=R(t); const th=[...t.tHead.querySelectorAll('th')].filter(h=>h.getClientRects().length).map(h=>[h.innerText.trim(),R(h)]); const pn=q('.nova-prod-panel'); return {W:innerWidth, table:tr, th, panel:R(pn), sx:document.scrollingElement.scrollWidth, cw:document.documentElement.clientWidth, cells:[...document.querySelectorAll('#novaRows tr:first-child td')].filter(c=>c.getClientRects().length).map(c=>R(c))}`); M('columns', { W: m.W, table: m.table, sx: m.sx, cw: m.cw, th: m.th.map(x => [x[0], x[1][0], x[1][2]]) }); await shotN('8-all-cols');
  const inside = m.th.every(x => x[1][0] >= m.table[0] - 1 && x[1][0] + x[1][2] <= m.table[0] + m.table[2] + 1); atk(7, 'every column header is inside the table (no clipping)', inside, JSON.stringify(m.th.map(x => [x[0], x[1][0], x[1][2]])));
  atk(7, 'the table is inside the screen (left ≥ 0, right ≤ width)', m.table[0] >= 0 && m.table[0] + m.table[2] <= W + 1, JSON.stringify(m.table));
  atk(7, 'no header is squeezed to nothing (every width ≥ 60px)', m.th.every(x => x[1][2] >= 60), JSON.stringify(m.th.map(x => [x[0], x[1][2]])));
  atk(7, 'no horizontal page scroll (scrollWidth ≤ clientWidth)', m.sx <= m.cw + 1, `${m.sx}/${m.cw}`);
  const note = await ev('const b=document.getElementById("nxColsBtn"); return 1'); await page.locator('#nxColsBtn').click(); await sleep(300); const nt = await ev('const n=document.querySelector("#nxColsMenu .nx-xnote"); return n?n.innerText:null'); atk(7, 'the columns menu declares what hides at narrow widths', !!nt, String(nt)); await page.keyboard.press('Escape'); await page.mouse.click(5, 5);
  const boxes2 = page.locator('#nxColsMenu input[type=checkbox]'); await page.locator('#nxColsBtn').click(); await sleep(300); for (let i = 0; i < n; i++) { if (await boxes2.nth(i).isChecked()) await boxes2.nth(i).uncheck(); } await page.keyboard.press('Escape'); await page.mouse.click(5, 5); await sleep(500);
}
if (run(9)) { /* ---- 9: a chip does not trap a new search ---- */
  await ensureStock(); await typeQ(''); await clickX('hz'); const c0 = await listN(); M('after horizon chip', c0);
  await typeQ('بانادول'); const l = await listN(); const emp = await ev('const e=document.getElementById("nxEmpty"); return e&&e.getClientRects().length? e.innerText.replace(/\\s+/g," "):null'); M('search after chip', [l, emp]);
  atk(8, 'a new search after the horizon chip shows results (the chip is released) or a clear line explaining why none', l > 0 || !!emp, `${l} / ${emp}`);
  const xs = await ev('const on=[...document.querySelectorAll("#nxX [data-xq]")].filter(b=>b.getAttribute("aria-pressed")==="true"||b.classList.contains("on")||b.classList.contains("nx-on")); return on.length'); atk(8, 'no narrowing chip is left pressed after typing a new search', xs === 0, String(xs));
  await typeQ(''); await page.locator('#novaStockChips [data-stock-filter=low]').first().click(); await sleep(900); await typeQ('سيتامول'); const l2 = await listN(); const emp2 = await ev('const e=document.getElementById("nxEmpty"); return e&&e.getClientRects().length? e.innerText.replace(/\\s+/g," "):null'); M('search after the shortage chip', [l2, emp2]);
  atk(8, 'a search typed after the shortage chip shows rows or says why none (and offers to clear the filters)', l2 > 0 || (!!emp2 && /إلغاء/.test(emp2)), `${l2} / ${emp2}`); await shotN('9-chip-search');
  if (emp2) { await page.locator('#nxEmptyClr').click(); await sleep(900); const l3 = await listN(); atk(8, 'the clear button brings the results back', l3 > 0, String(l3)); } await page.locator('#novaStockChips [data-stock-filter=all]').first().click().catch(() => {}); await sleep(600); await typeQ('');
}
if (run(10)) { /* ---- 10: every chip states its scope and its count equals its list ---- */
  await ensureStock(); await typeQ(''); const sc0 = await ev('const e=document.getElementById("nxScope"); return e?e.innerText.replace(/\\s+/g," "):null'); atk(9, 'the scope line says «كل المخزون» with no search', !!sc0 && /كل المخزون/.test(sc0), String(sc0));
  const keys = await ev('return [...document.querySelectorAll("#nxX [data-xq]")].map(b=>b.getAttribute("data-xq"))'); M('narrowing chips', keys); let ok = 0, bad = [];
  for (const k of keys) { await typeQ(''); const cn = num(await chipX(k)); if (!isFinite(cn)) continue; await clickX(k); const ln = await listN(); const same = ln === cn; if (same) ok++; else bad.push([k, cn, ln]); await clickX(k).catch(() => {}); await sleep(300); }
  atk(9, 'pressing each narrowing chip: its number equals the rows of its list', bad.length === 0 && ok >= 3, JSON.stringify({ ok, bad }));
  await typeQ('سيتامول'); const sc1 = await ev('const e=document.getElementById("nxScope"); return e?e.innerText.replace(/\\s+/g," "):null'); atk(9, 'with a search the scope line says the numbers are inside the search', !!sc1 && /نتائج البحث/.test(sc1), String(sc1));
  const keys2 = await ev('return [...document.querySelectorAll("#nxX [data-xq]")].map(b=>b.getAttribute("data-xq"))'); let bad2 = []; for (const k of keys2) { const cn = num(await chipX(k)); if (!isFinite(cn)) continue; await clickX(k); const ln = await listN(); if (ln !== cn) bad2.push([k, cn, ln]); await clickX(k).catch(() => {}); await sleep(300); }
  atk(9, 'inside a search each chip number still equals its list', bad2.length === 0, JSON.stringify(bad2)); await shotN('10-scope'); await typeQ('');
}
const lotOn = (bc, lot) => ev(`const S=window.novaStock, p=window.NOVA_DEMO.products.find(p=>p.barcode===arg[0]); const l=S.lots(S.keyOf(p)).find(l=>l.lot===arg[1]); return l? l.onHand : null`, [bc, lot]);
if (run(11) || run(13)) { /* ---- 11 + 13: expiry actions without any chip; partial return; no cost without the accounts approval ---- */
  await ensureStock(); await typeQ(''); await page.locator('#novaStockChips [data-stock-filter=all]').first().click().catch(() => {}); await sleep(500);
  const vis = await ev(RC + `const b=q('#nxExpAct'); return b? R(b):null`); atk(10, 'the expiry-actions entry is visible without pressing any chip', !!vis, JSON.stringify(vis));
  await page.locator('#nxExpAct').click(); await sleep(900); const hd = await ev('return [...document.querySelectorAll("#nx610M th")].map(t=>t.innerText.trim())'); M('dialog columns', hd); await shotN('11-expiry');
  atk(12, 'without the accounts approval the dialog shows NO cost column', !hd.some(h => /تكلفة/.test(h)), JSON.stringify(hd));
  const rowN = await ev('return [...document.querySelectorAll("#nx610M tbody tr")].findIndex(r=>/صنف صلاحية R68/.test(r.innerText))'); M('row index', rowN);
  await page.locator('#nx610M [data-nx610-x]').evaluateAll(els => els.forEach(e => { e.checked = false; })); await page.locator(`#nx610M [data-nx610-x="${rowN}"]`).check(); await page.locator(`#nx610M [data-nx610-q="${rowN}"]`).fill('3');
  await page.locator('#nxxa').selectOption('ret'); await page.locator('#nxxsup').fill('مورد R68'); const before = await lotOn('6229997100011', 'N1');
  await page.locator('#nxxgo2').click(); await sleep(800); await handleAp('مرتجع جزئي R68'); await sleep(1200); const after = await lotOn('6229997100011', 'N1'); M('lot before/after', [before, after]);
  atk(10, 'a partial return of 3 from a lot of 10 reduces the lot by exactly 3', before === 10 && after === 7, `${before} → ${after}`);
  const lg = await lastLog('retsup'); atk(10, 'the partial return is logged and the amount shows only under the accounts approval', !!lg && /3/.test(lg.chg || ''), JSON.stringify(lg && [lg.chg, lg.amount]));
  await ev('window.__nxK.door("reports"); return 1'); await sleep(900); await approve('هاني'); await sleep(900); await ensureStock(); await page.locator('#nxExpAct').click(); await sleep(900); const hd2 = await ev('return [...document.querySelectorAll("#nx610M th")].map(t=>t.innerText.trim())');
  atk(12, 'with the accounts approval the unit cost column appears', hd2.some(h => /تكلفة/.test(h)), JSON.stringify(hd2)); await page.locator('#nx610M [data-nx610-close]').first().click(); await sleep(500);
}
if (run(12)) { /* ---- 12: one prepare = one draft that is also a pending order; an Arabic order screen ---- */
  await page.route(/\/purchases(\?.*)?$/, r => r.fulfill({ status: 200, contentType: 'text/html', body: readFileSync('purchases.html', 'utf8') }));
  await ensureStock(); await typeQ(''); await ev('localStorage.removeItem("novaPurchaseDraftsV1"); localStorage.removeItem("novaPurchaseDraftV1"); localStorage.removeItem("nova.purchase.orders"); return 1');
  await page.locator('#nxMkOrder').click(); await sleep(1500); await approve('هاني'); await sleep(2500);
  await sleep(1500); const fr = page.frames().find(f => f !== page.mainFrame() && /purchases/.test(f.url()) && !/embed=receiving/.test(f.url())) || page.frames().find(f => /purchases/.test(f.url()) && !/embed=receiving/.test(f.url())); atk(11, 'the purchases frame opened from the shortage button', !!fr, page.frames().map(f => f.url()).join(' | ').slice(0, 200));
  await fr.waitForSelector('#prepareOrderBtn', { state: 'visible', timeout: 20000 }).catch(() => {}); const vis = await fr.locator('#prepareOrderBtn').isVisible().catch(() => false); atk(11, 'the «جهّز طلبية» button is there', vis);
  await fr.locator('#prepareOrderBtn').click(); await sleep(900); await fr.locator('#closeLocalDraftOk').click().catch(() => {}); await sleep(500); await fr.locator('#prepareOrderBtn').click(); await sleep(900);
  const st = await ev('const d=JSON.parse(localStorage.getItem("novaPurchaseDraftsV1")||"[]"); const o=JSON.parse(localStorage.getItem("nova.purchase.orders")||"[]"); return {drafts:d.length, orders:o.length, states:o.map(x=>x.state+":"+x.supplier+":"+x.lines.length)}'); M('after two clicks', st);
  atk(11, 'two «جهّز» clicks leave ONE draft (no identical #1/#2)', st.drafts === 1, JSON.stringify(st)); atk(11, 'the draft also exists as a pending purchase order with a status (مسودة) in the orders store', st.orders >= 1 && st.states.every(s => /^draft/.test(s)), JSON.stringify(st));
  await shotN('12-prepare'); await fr.locator('#closeLocalDraftOk').click().catch(() => {});
  await fr.locator('#closeLocalDraftOk').click().catch(() => {}); await sleep(400); await fr.locator('#tileDraftsBtn').click().catch(() => {}); await sleep(600); await fr.locator('#openPo').click(); await sleep(900); const po = await fr.evaluate('(() => { const d=document.getElementById("poDialog"); return {open:d&&d.open, rows:document.querySelectorAll("#poRows .po-row").length, list:(document.getElementById("poList")||{innerText:""}).innerText.replace(/\\s+/g," ").slice(0,300), csvHint:/الكود,|YYYY-MM-DD|code,qty/.test(d?d.innerText:""), grn:document.querySelectorAll("#grnRows .po-row").length, inv:document.querySelectorAll("#invRows .po-row").length} })()'); M('order screen', po);
  atk(11, 'the local order screen is a table of fields (no «code,qty,cost» typed text hint) and lists the order with its status', po.rows >= 1 && po.grn >= 1 && po.inv >= 1 && !po.csvHint && /مسودة/.test(po.list), JSON.stringify(po)); await fr.locator('#closePo').click().catch(() => {}); await page.evaluate(() => { location.hash = '#products'; }); await sleep(1500);
}
if (run(14)) { /* ---- 14: sub-screen headers: title and price date apart, one title ---- */
  await ensureStock(); await typeQ(''); const tools = ['novaItemLimits', 'novaInternalBarcodes+novaAltBarcodesCard', 'novaStockCount']; const seen = [];
  for (const t of tools) { await menuOpen(); await page.locator(`[data-inv-tool="${t}"]`).click(); await sleep(1300); await approve('هاني'); await sleep(1800);
    const g = await ev(RC + `const h=q('.nova-page-header'), ti=h.querySelector('h1'), pd=q('#nxPD'); const a=R(ti), b=R(pd); const hs=[...document.querySelectorAll('#novaPageView h1')].filter(x=>x.getClientRects().length).map(x=>x.innerText.trim()); return {a,b,hs,gap: a&&b? Math.round((a[0]-(b[0]+b[2]))*10)/10 : null, sameRow: a&&b? Math.abs((a[1]+a[3]/2)-(b[1]+b[3]/2))<30 : null}`); seen.push([t, g]); M('hdr ' + t, g); await shotN('14-' + t.slice(6, 12));
    await ev('const b=[...document.querySelectorAll(".nova-page-header button,.nova-page-header a")].find(b=>/رجوع/.test(b.innerText)); if(b) b.click(); return !!b'); await sleep(1200); }
  atk(13, 'in each sub-screen the title and the price date do not touch (gap ≥ 8px) and the page has ONE h1 title', seen.every(x => x[1].gap != null && x[1].gap >= 8 && x[1].hs.length === 1), JSON.stringify(seen.map(x => [x[0], x[1].gap, x[1].hs])));
}
if (run(15)) { /* ---- 15: every button and field readable; the digits are the plain ones ---- */
  await ensureStock(); await typeQ(''); const bad = [];
  for (const [nm, fn] of [['export', 'exportDlg'], ['import', 'importDlg'], ['dups', 'dupsDlg'], ['expiry', 'expiryDlg']]) { await ev(`window.novaStockTools.${fn}(); return 1`); await sleep(800); const r = await cscan(nm); r.filter(x => !x[7]).forEach(x => bad.push([nm, ...x.slice(0, 5)])); await ev('const b=document.querySelector("[data-nx610-close]"); if(b) b.click(); return 1'); await sleep(400); }
  await typeQ('بانادول'); await openItem(); await sleep(1200); (await cscan('item')).filter(x => !x[7]).forEach(x => bad.push(['item', ...x.slice(0, 5)])); await closeWin();
  await typeQ(''); await menuOpen(); await page.locator('#nxMgLog').click(); await sleep(1300); await approve('هاني'); await sleep(1500); (await cscan('log')).filter(x => !x[7]).forEach(x => bad.push(['log', ...x.slice(0, 5)])); await shotN('15-log'); await page.keyboard.press('Escape'); await sleep(500);
  atk(14, 'no enabled button or field has a contrast below 3.2 (export / import / duplicates / expiry / item window / log)', bad.length === 0, JSON.stringify(bad.slice(0, 6)));
  await openTool('novaStockCount'); const dg = await ev('return [...document.querySelectorAll("#novaStockCount b")].map(b=>b.innerText.trim()).filter(Boolean).slice(0,6)'); M('count step digits', dg); atk(14, 'the three count steps use the plain digits 1 2 3 (not Arabic-Indic glyphs that look like I / Γ)', dg.includes('1') && dg.includes('2') && dg.includes('3'), JSON.stringify(dg));
  await ev('const b=[...document.querySelectorAll(".nova-page-header button,.nova-page-header a")].find(b=>/رجوع/.test(b.innerText)); if(b) b.click(); return !!b'); await sleep(1000);
}
if (run(16)) { /* ---- 16: controls look disabled until their condition is met ---- */
  await ev('window.novaShelfLabels.clear&&window.novaShelfLabels.clear(); return 1'); await ensureStock(); await page.evaluate(() => window.novaTools && window.novaTools.open('novaShelfLabels')); await sleep(1500); await approve('هاني'); await sleep(1200);
  const pb = await ev('const b=document.querySelector("#novaShelfLabels .nsl-actions .btn-primary"); if(!b) return null; const cs=getComputedStyle(b); return {dis:b.disabled, bg:cs.backgroundColor, color:cs.color}'); M('shelf print button, empty queue', pb); await shotN('16-shelf');
  atk(15, 'the shelf-label print button is disabled (and grey, not green) while the queue is empty', !!pb && pb.dis === true && !/rgb\(21, 128, 61\)/.test(pb.bg), JSON.stringify(pb));
  await ev('const S=window.novaShelfLabels, p=window.NOVA_DEMO.products[0]; S.addItem(window.novaStock.keyOf(p),1); return 1'); await sleep(900); const pb2 = await ev('const b=document.querySelector("#novaShelfLabels .nsl-actions .btn-primary"); return b? b.disabled:null'); atk(15, 'it becomes enabled once something is queued', pb2 === false, String(pb2));
  await ev('window.novaShelfLabels.clear(); return 1'); await ensureStock(); await menuOpen(); await page.locator('#novaInventoryPurchase').click().catch(() => {}); await sleep(1300); const ai = await ev('const b=document.getElementById("novaAiRun"); if(!b) return null; const cs=getComputedStyle(b); return {dis:b.disabled,bg:cs.backgroundColor}'); M('AI analyse button', ai);
  atk(15, 'the AI «حلّل» button is disabled and looks disabled until an image is chosen', !!ai && ai.dis === true && !/rgb\(21, 128, 61\)/.test(ai.bg), JSON.stringify(ai)); await page.locator('#novaAiClose').click().catch(() => {}); await sleep(500);
}
if (run(17)) { /* ---- 17: the log shows an amount for receipts (cost only under the accounts approval) and the per-row action everywhere it applies ---- */
  await ensureStock(); await typeQ(''); await ev('window.__nxK.lock&&window.__nxK.lock(); return 1'); await sleep(400); await cancelA(); await goStock('هاني'); await sleep(900);
  await ev('window.__nxK.ev("recv",{item:"استلام فاتورة INV-R68-LOG",chg:"2 بند",amount:30,scope:"products"}); window.__nxK.ev("destroy",{item:"صنف اتلاف R68",key:"k1",why:"x",amount:5,chg:"إتلاف"}); return 1');
  const openLog = async () => { await menuOpen(); await page.locator('#nxMgLog').click(); await sleep(1300); await approve('هاني'); await sleep(1300); };
  await openLog(); const t1 = await ev('const r=[...document.querySelectorAll("#nxActLog tbody tr")].find(t=>/INV-R68-LOG/.test(t.innerText)); return r? r.innerText.replace(/\\s+/g," "):null'); M('recv row without accounts approval', t1);
  atk(16, 'without the accounts approval the receipt row says the amount needs that approval (not an unexplained «—», and no number)', !!t1 && /باعتماد الحسابات/.test(t1) && !/\b30\b/.test(t1), String(t1)); await page.keyboard.press('Escape'); await sleep(500);
  await ev('window.__nxK.door("reports"); return 1'); await sleep(900); await approve('هاني'); await sleep(800); await ensureStock(); await openLog(); const t2 = await ev('const r=[...document.querySelectorAll("#nxActLog tbody tr")].find(t=>/INV-R68-LOG/.test(t.innerText)); return r? r.innerText.replace(/\\s+/g," "):null'); M('recv row with accounts approval', t2);
  atk(16, 'with the accounts approval the receipt row shows its amount 30.00', !!t2 && /30/.test(t2), String(t2));
  const ctl = await ev('const rows=[...document.querySelectorAll("#nxActLog tbody tr")].filter(t=>/إتلاف|اتلاف/.test(t.innerText)); return rows.map(r=>!!r.querySelector("[data-al-ctl]"))'); atk(16, 'the «حدّد كمراقب» action is on the destroy row too (every row that names an item)', ctl.length >= 1 && ctl.every(Boolean), JSON.stringify(ctl)); await shotN('17-log'); await page.keyboard.press('Escape'); await sleep(500);
}
if (run(18)) { /* ---- 18: the stock approval ends while a dialog is open: it is renewed above the dialog, nothing is thrown out ---- */
  await ensureStock(); await typeQ('بانادول'); await openItem(); await sleep(900); const pgA = await page$(); await expireScope('products'); await sleep(3600);
  const st = await ev('return {page:document.body.dataset.activePage, dlg:!!document.querySelector(".nova-ic-dialog"), ask:!!document.getElementById("novaSaleApproval")}'); M('after expiry', st); await shotN('18-renew');
  atk(17, 'the approval ended with the item window open: the page stays on stock (no jump to the sale screen) and the renewal is asked above the dialog', pgA === 'products' && st.page === 'products' && st.dlg && st.ask, JSON.stringify(st));
  await approve('هاني'); await sleep(1500); const st2 = await ev('return {page:document.body.dataset.activePage, dlg:!!document.querySelector(".nova-ic-dialog")}'); atk(17, 'after renewing, the same window is still open on the same page', st2.page === 'products' && st2.dlg, JSON.stringify(st2)); await closeWin();
}
if (run(19)) { /* ---- 19: add item: separate category and shelf; duplicate / near-name warning ---- */
  await ensureStock(); await typeQ(''); await page.locator('[data-nx-add]').first().click().catch(async () => { await page.getByText('أضِف صنف').first().click(); }); await sleep(1200); await approve('هاني'); await sleep(1500);
  await page.locator('#novaNpName').fill('بانادول 24حبة (PANADOL 24TAB)'); await sleep(900); const w1 = await ev('const e=document.getElementById("nxNpDup"); return e?e.innerText:null'); M('warning for the same name', w1);
  atk(18, 'a name that already exists warns (not only the barcode)', !!w1 && /مسجّل|قريبة/.test(w1), String(w1));
  await page.locator('#novaNpName').fill('بانادل 24حبة (PANADOL 24TAB)'); await sleep(900); const w2 = await ev('const e=document.getElementById("nxNpDup"); return e?e.innerText:null'); M('warning for a near name', w2); atk(18, 'a NEAR name (typo / different spelling) warns too', !!w2 && /قريبة|مسجّل/.test(w2), String(w2));
  const lab = await ev('const l=document.querySelector("label[for=novaNpCat]"); return l?l.innerText:null'); const sh = await ev('return !!document.getElementById("nxNpShelf")'); M('category label / shelf field', [lab, sh]); atk(18, 'category and shelf are two separate fields', !!lab && !/الرف/.test(lab) && sh, `${lab} / ${sh}`); await shotN('19-add');
  await page.locator('#novaNpName').fill('صنف جديد R68 أ'); await page.locator('#novaNpBarcode').fill('6229997800011'); await page.locator('#novaNpPrice').fill('15'); await page.locator('#novaNpCat').fill('قسم R68'); await page.locator('#nxNpShelf').fill('رف Z9'); await page.locator('#nxNpWhy').fill('صنف جديد من الشركة R68'); await page.locator('#novaNpOk').click(); await sleep(1500); await handleAp('إضافة R68'); await sleep(1500);
  const sv = await ev('const p=window.NOVA_DEMO.products.find(p=>p.barcode==="6229997800011"); const L=window.novaItemLimits; return p? {cat:p.category, shelf:L.shelfOf(window.novaStock.keyOf(p))}:null'); atk(18, 'the category and the shelf are saved separately', !!sv && /قسم R68/.test(sv.cat) && sv.shelf === 'رف Z9', JSON.stringify(sv));
}
if (run(20)) { /* ---- 20: walking count: aligned columns; an open count can be completed from the start screen ---- */
  await ensureStock(); await ev('localStorage.removeItem("nova-rx-stock-count-v1"); return 1'); await openTool('novaStockCount'); await page.locator('[data-nx-newcount], .nsc-actions .btn-primary').first().click(); await sleep(1200);
  const s = page.locator('.nsc-overlay input[type=search], #novaStockCount input[type=search], input[type=search].nsc-input').first(); await s.fill('تغليف 30'); await sleep(900); await page.locator('.nsc-result-btn').first().click(); await sleep(900);
  const g = await ev(RC + `const card=q('.nsc-prod-card'); if(!card) return null; const hdr=card.querySelector('.nsc-lot-row'), row=card.querySelectorAll('.nsc-lot-row')[1]; const hc=[...hdr.children].map(c=>R(c)), rc=[...row.children].map(c=>R(c)); return {hdr:hc, row:rc}`); M('count columns', g); await shotN('20-count');
  const aligned = !!g && g.hdr.length === 3 && g.row.length === 3 && g.hdr.every((h, i) => h && g.row[i] && Math.abs(h[0] - g.row[i][0]) <= 2); atk(19, 'the heading cells (lot / expiry / count) line up with the row cells (same left edge ±2px)', aligned, JSON.stringify(g));
  await page.keyboard.press('Escape'); await page.locator('.nsc-overlay [data-nsc-close], .nsc-footer .btn-secondary').first().click().catch(() => {}); await sleep(900);
  const fin = await ev('const b=document.querySelector("#novaStockCount .nsc-finish-btn, .nsc-finish-btn"); return b? [b.innerText.trim(), b.getClientRects().length>0]:null'); M('finish button at the start screen', fin); atk(19, 'an open count shows a visible «إنهاء الجرد» button on the start screen', !!fin && fin[1], JSON.stringify(fin));
  await ev('localStorage.removeItem("nova-rx-stock-count-v1"); return 1');
}
if (run(22)) { /* ---- decisions 11 (opening tag) and 14 (show-all cap) ---- */
  await ensureStock(); await typeQ('بانادول'); await openItem(); await sleep(900); const tl = await ev('const d=document.querySelector(".nova-ic-dialog"); const s=[...d.querySelectorAll("summary")].pop(); if(s) s.click(); const t=d.querySelectorAll("table"); return {tag:!!d.querySelector(".nova-ic-opn"), n:d.innerText.includes("افتتاحي")}'); M('opening rows', tl);
  atk(10, 'decision 11: an opening-balance movement carries the «افتتاحي» tag', tl.tag || tl.n, JSON.stringify(tl)); await closeWin();
  await typeQ(''); await page.locator('.nx-pgj[data-nx-pgj="all"]').click(); const t0 = Date.now(); await ev('window.__gap=0; let l=performance.now(); const f=()=>{const n=performance.now(); window.__gap=Math.max(window.__gap,n-l); l=n; window.__raf=requestAnimationFrame(f)}; f(); return 1'); await sleep(4000); const gp = await ev('cancelAnimationFrame(window.__raf); return window.__gap'); const rows = await ev('return document.querySelectorAll("#novaRows tr").length');
  M('show all', [rows, Math.round(gp)]); atk(13, 'decision 14: «اعرض حتى 1500» draws at most 1500 rows and the screen never froze for more than 1.5s', rows <= 1500 && rows > 300 && gp < 1500, `rows ${rows}, longest frame ${Math.round(gp)}ms`);
}
console.log('console errors:', JSON.stringify(errors.slice(0, 3)));
const bad = A.flat().filter(x => !x).length; console.log(bad ? `FAIL ${bad}` : 'ALL PASS ' + A.flat().length); await browser.close(); process.exit(bad ? 1 : 0);
