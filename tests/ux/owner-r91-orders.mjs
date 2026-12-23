// OWNER-R91 (orders screen, owner member verdict 8.5/10 on fb90, target 9): real mouse at FB_W x FB_H (1366x768 and 1920x959). Six items: fresh approval for a selling-price change (item card), new supplier from Receive (fresh approval + layout hit-test), cancel of an invoice that entered on a negative balance, cost typed on the spot for an item with no purchase price, the who/approved/when line of a history row, and a REAL shift close/reopen. Run: NOVA_URL=<local server of the repo> FB_W=1920 FB_H=959 SHOTS=<dir> node tests/ux/owner-r91-orders.mjs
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
  let fr = purFrame();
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
  await rcv(); const rc0 = await rcvRect(); let rf = rc0.rf;
  const sOff = async () => { const o = await frOff(); const fo = await inF(() => { const f = document.getElementById('receiveFrame'); const r = f.getBoundingClientRect(); return [r.left, r.top]; }); return [o[0] + fo[0], o[1] + fo[1]]; };
  const rcl = async (sel) => { const o = await sOff(); const r = await rf.evaluate(s => { const e = document.querySelector(s); if (!e) return null; e.scrollIntoView({ block: 'nearest' }); const q = e.getBoundingClientRect(); return [q.left, q.top, q.width, q.height]; }, sel); if (!r) return false; await page.mouse.click(o[0] + r[0] + r[2] / 2, o[1] + r[1] + r[3] / 2); return true; };
  const addR = async q => { await rcl('#rcvScan'); await page.keyboard.type(q, { delay: 20 }); await sleep(700); await page.keyboard.press('Enter'); await sleep(700); };
  const rLines = () => rf.evaluate(() => document.querySelectorAll('#rcvLines .rcv-line').length);
  const rClear = async () => { let g = 0; while ((await rLines()) > 0 && g++ < 10) { await rcl('#rcvLines .rcv-line:last-child .rcv-del'); await sleep(350); } await rf.evaluate(() => { const s = document.getElementById('rcvScan'); s.value = ''; const u = document.getElementById('rcvScanSug'); u.hidden = true; u.innerHTML = ''; const t = document.getElementById('nxRcvUndoBtn'); }); };
  const snap = () => rf.evaluate(() => [...document.querySelectorAll('#rcvLines .rcv-line')].map(l => ['q', 'qty', 'bonus', 'cost', 'price', 'exp', 'lot'].map(f => (l.querySelector('[data-f=' + f + ']') || {}).value || '').join('|')));
  const setField = async (row, f, v) => { await rcl('#rcvLines .rcv-line:nth-child(' + row + ') [data-f=' + f + ']'); await page.keyboard.press('Control+a'); await page.keyboard.type(v, { delay: 15 }); await page.keyboard.press('Tab'); await sleep(200); };
  const tst = () => rf.evaluate(() => { const t = document.getElementById('nxRcvUndo'); if (!t || t.hidden) return null; const R = e => { const r = e.getBoundingClientRect(); return { l: r.left, t: r.top, r: r.right, b: r.bottom }; }; const hit = (a, b) => Math.min(a.r, b.r) - Math.max(a.l, b.l) > 1 && Math.min(a.b, b.b) - Math.max(a.t, b.t) > 1; const tr = R(t), btn = document.getElementById('nxRcvUndoBtn').getBoundingClientRect(), x = t.querySelector('.nx-ut'); let cov = 0, hdr = 0; document.querySelectorAll('#rcvLines .rcv-line').forEach((l, i) => l.querySelectorAll('.rcv-fld, .rcv-del, .rcv-lbl').forEach(c => { if (c.getClientRects().length && hit(tr, R(c))) { cov++; if (i === 0) hdr++; } })); const ls = document.querySelectorAll('#rcvLines .rcv-line'); return { box: [tr.l, tr.t, tr.r - tr.l, tr.b - tr.t].map(Math.round), btn: [btn.width, btn.height].map(v => Math.round(v * 10) / 10), left: t.querySelector('.nx-ul').textContent.trim(), leftFs: parseFloat(getComputedStyle(t.querySelector('.nx-ul')).fontSize), fs: parseFloat(getComputedStyle(x).fontSize), clipped: x.scrollHeight > x.clientHeight + 1, cov, hdr, lastBottom: ls.length ? Math.round(ls[ls.length - 1].getBoundingClientRect().bottom) : null, txt: x.textContent.trim() }; });
  const rcpts = () => ev(`return JSON.parse(localStorage.getItem('nova-rx-receipts-v1')||'[]')`);
  const prodInfo = () => ev(`const S=window.novaStock; const p=(window.NOVA_DEMO.products||[]).find(x=>/بانادول 24/.test(x.name)); const k=S.keyOf(p); const lots=S.lots(k)||[]; return {key:k, name:p.name, price:p.price, onHand:lots.reduce((a,l)=>a+(Number(l.onHand)||0),0), lots:lots.map(l=>[l.lot,l.expiry,l.onHand])}`);
  const rdlg = () => rf.evaluate(() => { const d = document.getElementById('novaDlg'); return d && d.getClientRects().length ? d.innerText.replace(/\s+/g, ' ') : ''; });
  const rdlgBtn = async label => { const b = await rf.evaluate(l => { const d = document.getElementById('novaDlg'); if (!d) return null; const x = [...d.querySelectorAll('button')].find(e => e.innerText.trim() === l); if (!x) return null; const r = x.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }, label); if (!b) return false; const o = await sOff(); await page.mouse.click(o[0] + b[0], o[1] + b[1]); await sleep(900); return true; };
  const apDlg = async () => { for (const f of [page.mainFrame(), rf]) { if (await f.locator('#novaSaUser').isVisible().catch(() => false)) return f; } return null; };
  const apText = async () => { const f = await apDlg(); return f ? f.evaluate(() => document.getElementById('novaSaleApproval').innerText.replace(/\s+/g, ' ').slice(0, 700)) : ''; };
  const apAnswer = async name => { const f = await apDlg(); if (!f) return false; await f.locator('#novaSaUser').fill(name); await f.locator('#novaSaleApproval [data-sa-ok]').click(); await sleep(1100); return true; };
  const apCancel = async () => { const f = await apDlg(); if (!f) return false; await f.locator('#novaSaleApproval [data-sa-cancel]').click(); await sleep(900); return true; };
  const apErr = async () => { const f = await apDlg(); return f ? f.evaluate(() => (document.querySelector('#novaSaleApproval [data-sa-err]') || {}).innerText || '') : ''; };
  const fillRcv = async (inv, o) => {
    await rcv(); await rClear(); await addR('بانادول'); await sleep(400);
    await rf.locator('#rcvInv').fill(inv); await rf.locator('#rcvSup').selectOption({ label: 'أوميت' });
    const L = rf.locator('.rcv-line').first();
    for (const [f, v] of Object.entries(o)) await L.locator('[data-f="' + f + '"]').fill(v);
    await sleep(300);
  };
  const sec = async (i, name, fn) => { try { await fn(); } catch (e) { atk(i, name + ' — section crashed: ' + String(e && e.message || e).slice(0, 200), false); try { await shotN('91-crash-' + name.replace(/\W/g, '')); M('crash dump', JSON.stringify({ main: (await page.evaluate(() => document.body.innerText)).replace(/\s+/g, ' ').slice(0, 250), rf: (await rf.evaluate(() => document.body.innerText).catch(() => '')).replace(/\s+/g, ' ').slice(0, 250), stack: String(e && e.stack || '').split('\n').slice(0, 4).join(' | ').slice(0, 400) })); } catch (e2) {} } };
  const prodBy = re => ev(`const S=window.novaStock; const p=(window.NOVA_DEMO.products||[]).find(x=>new RegExp(arg).test(x.name)); const k=S.keyOf(p); const lots=S.lots(k)||[]; return {key:k,name:p.name,price:p.price,avail:S.available(k),hasLots:S.hasLots(k),onHand:lots.reduce((a,l)=>a+(Number(l.onHand)||0),0)}`, re);
  const fillRcv2 = async (q, inv, sup, o) => { await inF(() => { const x = document.getElementById('purHistoryDetailOverlay'); if (x) x.remove(); }); await rcv(); await rClear(); await addR(q); await sleep(400); await rf.locator('#rcvInv').fill(inv); await rf.locator('#rcvSup').selectOption({ label: sup }); const L = rf.locator('.rcv-line').first(); for (const [f, v] of Object.entries(o)) await L.locator('[data-f="' + f + '"]').fill(v); await sleep(300); };
  const confirmRcv = async name => { await rcl('#rcvOk'); await sleep(1300); await rdlgBtn('استلم'); await sleep(900); if (name) { await apAnswer(name); await sleep(2500); } };
  const openInv = async inv => { await tab('history'); await sleep(900); await inF(v => { const c = [...document.querySelectorAll('.pur-hist-card')].find(x => x.innerText.includes(v)); if (c) c.scrollIntoView({ block: 'center' }); }, inv); const pos = await inF(v => { const c = [...document.querySelectorAll('.pur-hist-card')].find(x => x.innerText.includes(v)); if (!c) return null; const r = c.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }, inv); if (!pos) return false; const o = await frOff(); await page.mouse.click(o[0] + pos[0], o[1] + pos[1]); await sleep(900); return true; };
  const cancelUI = async (reason, name) => { await fclick('#purHistCancelWhy'); await page.keyboard.type(reason, { delay: 10 }); await fclick('#purHistCancelBtn'); await sleep(1300); if (name) { await apAnswer(name); await sleep(2500); } return inF(() => (document.getElementById('purHistCancelMsg') || {}).innerText || ''); };
  const hitAll = ids => rf.evaluate(ids => { const o = {}; for (const id of ids) { const e = document.getElementById(id); if (!e || !e.getClientRects().length) { o[id] = { ok: false, why: 'not visible' }; continue; } const r = e.getBoundingClientRect(); const pts = [[r.left + 4, r.top + 4], [r.left + r.width / 2, r.top + r.height / 2], [r.right - 4, r.bottom - 4]]; const tops = pts.map(([x, y]) => { const t = document.elementFromPoint(x, y); return t && (t === e || e.contains(t)) ? 1 : (t ? (t.id || t.className || t.tagName) : 0); }); o[id] = { ok: tops.every(v => v === 1), r: [r.left, r.top, r.width, r.height].map(Math.round), tops }; } return o; }, ids);
  const supLogs = async () => (await logAll()).filter(x => x.kind === 'supnew');

  /* ===== item 2: «+ مورد جديد» — layout + fresh approval + who/when ===== */
  await sec(1, 'S-A', async () => {
    await rcv(); await rClear(); await rcl('#rcvSup'); await rf.locator('#rcvSup').selectOption('__new'); await sleep(600);
    const ids = ['rcvSupNew', 'rcvSupAdd', 'rcvInv', 'rcvDate', 'rcvOk'];
    const h = await hitAll(ids); M('supplier box hit-test', JSON.stringify(h));
    atk(1, 'S-A the new-supplier name box, «إضافة», invoice box, date box and the confirm button are all fully reachable by the mouse (' + ids.map(i => i + ':' + (h[i] && h[i].ok ? 'ok' : 'COVERED')).join(' ') + ')', ids.every(i => h[i] && h[i].ok), JSON.stringify(h));
    await shotN('91-2-supbox');
    const sz = await rf.evaluate(() => ['rcvSupNew', 'rcvSupAdd'].map(i => { const r = document.getElementById(i).getBoundingClientRect(); return [Math.round(r.width), Math.round(r.height)]; }));
    atk(1, 'S-A the name box and «إضافة» are at least 44px tall (' + JSON.stringify(sz) + ')', sz.every(s => s[1] >= 44 && s[0] >= 60));
    const L0 = (await supLogs()).length, rec0 = await ev(`return JSON.parse(localStorage.getItem('nova-rx-supplier-new-v1')||'[]').length`);
    await rcl('#rcvSupNew'); await page.keyboard.type('مورد اختبار R91', { delay: 15 }); await rcl('#rcvSupAdd'); await sleep(1400);
    const t1 = await apText(); M('new supplier approval', t1.slice(0, 400)); await shotN('91-2-supplier-approval');
    atk(1, 'S-A «إضافة» opens a FRESH approval naming the new supplier', /مورد اختبار R91/.test(t1) && /طازج|اعتماد/.test(t1), t1);
    await apCancel(); await sleep(700);
    const opts0 = await rf.evaluate(() => [...document.getElementById('rcvSup').options].map(o => o.text));
    const rec1 = await ev(`return JSON.parse(localStorage.getItem('nova-rx-supplier-new-v1')||'[]').length`);
    atk(1, 'S-A declining the approval creates NOTHING (no option, no record, no log; «' + (await rf.evaluate(() => (document.getElementById('rcvMsg') || {}).innerText || '')).slice(0, 50) + '»)', !opts0.some(o => /مورد اختبار R91/.test(o)) && rec1 === rec0 && (await supLogs()).length === L0);
    await rcl('#rcvSupAdd'); await sleep(1300); await apAnswer('منى علي'); const e1 = await apErr();
    atk(1, 'S-A the cashier\'s own name is refused as the approver («' + e1.slice(0, 60) + '») and nothing is created', /غير الكاشير/.test(e1) && (await ev(`return JSON.parse(localStorage.getItem('nova-rx-supplier-new-v1')||'[]').length`)) === rec0);
    await apAnswer('هاني'); await sleep(1500);
    const rec2 = await ev(`return JSON.parse(localStorage.getItem('nova-rx-supplier-new-v1')||'[]')`), sl = await supLogs();
    const opts1 = await rf.evaluate(() => { const s = document.getElementById('rcvSup'); return { sel: s.options[s.selectedIndex] && s.options[s.selectedIndex].text }; });
    M('after approval', JSON.stringify({ rec: rec2.slice(-1), log: sl[0], opts1 }));
    atk(1, 'S-A another name approves: the supplier is created and selected (' + opts1.sel + ')', /مورد اختبار R91/.test(opts1.sel || ''));
    atk(1, 'S-A the record keeps who created it (منى علي), who approved it (هاني) and when', rec2.length === rec0 + 1 && rec2[rec2.length - 1].by === 'منى علي' && rec2[rec2.length - 1].ap === 'هاني' && !!Date.parse(rec2[rec2.length - 1].at), JSON.stringify(rec2.slice(-1)));
    atk(1, 'S-A the activity log has a «إنشاء مورد جديد» line with the approver', sl.length === L0 + 1 && sl[0].ap === 'هاني' && /مورد اختبار R91/.test(sl[0].r || sl[0].item || JSON.stringify(sl[0])), JSON.stringify(sl[0]));
    /* first invoice from it */
    await addR('بانادول'); await sleep(500); await rf.locator('#rcvInv').fill('R91-S1');
    const L = rf.locator('.rcv-line').first(); for (const [f, v] of Object.entries({ qty: '1', cost: '10', exp: '12/27', lot: 'S1' })) await L.locator('[data-f="' + f + '"]').fill(v); await sleep(300);
    await rcl('#rcvOk'); await sleep(1500); const ask = await rdlg(); M('first invoice dialog', ask.slice(0, 500));
    atk(1, 'S-A the first invoice names the new supplier with who created it and who approved it', /مورد جديد/.test(ask) && /منى علي/.test(ask) && /هاني/.test(ask), ask);
    await rdlgBtn('استلم'); await sleep(900); await apAnswer('هاني'); await sleep(2500);
    const rs = (await rcpts()).find(x => x.invoice === 'R91-S1');
    atk(1, 'S-A the invoice is saved with the supplier creator + approver', !!rs && !!rs.supNew && rs.supNew.by === 'منى علي' && rs.supNew.ap === 'هاني', JSON.stringify(rs && rs.supNew));
  });

  /* ===== item 3: cancel of an invoice that came in on a NEGATIVE balance ===== */
  await sec(2, 'S-B', async () => {
    await ev(`const p=window.NOVA_DEMO.products.find(x=>/كونكور 5 30 حبة/.test(x.name)); p.stock=200; return p.stock`);
    const K0 = await prodBy('كونكور 5 30 حبة'); M('before seed', JSON.stringify(K0));
    await ev(`const S=window.novaStock, p=window.NOVA_DEMO.products.find(x=>/كونكور 5 30 حبة/.test(x.name)); const q=Math.ceil(S.available(S.keyOf(p)))+7; window.novaSales.add({id:'S-R91-N',number:'R91-0001',at:new Date(Date.now()-3600e3).toISOString(),customer:'x',customerId:'',cashier:'منى علي',payment:'cash',status:'final',subtotal:1,discount:0,vat:0,total:1,received:1,change:0,lines:[{name:p.name,barcode:p.barcode,unit:'box',unitFactor:1,price:1,qty:q,discount:0}]}); return q`);
    const Kn = await prodBy('كونكور 5 30 حبة'); M('negative balance', JSON.stringify(Kn));
    atk(2, 'S-B setup: the item is at a NEGATIVE balance (' + Kn.avail + ') before the invoice', Kn.avail < 0 && !Kn.hasLots);
    await fillRcv2('كونكور 5 30 حبة', 'R91-N1', 'أوميت', { qty: '100', cost: '10', exp: '12/27', lot: 'N1' }); await confirmRcv('هاني');
    const rN = (await rcpts()).find(x => x.invoice === 'R91-N1'); const Ka = await prodBy('كونكور 5 30 حبة'); M('after receive', JSON.stringify(Ka));
    atk(2, 'S-B the invoice (100 boxes) is recorded on the negative balance', !!rN && !rN.pending);
    const cc = await ev(`return window.novaR90.cancelCheck(JSON.parse(localStorage.getItem('nova-rx-receipts-v1')).find(r=>r.invoice==='R91-N1'))`);
    M('cancelCheck', JSON.stringify(cc));
    atk(2, 'S-B no sale after the receipt → the sold-check finds nothing to block (' + JSON.stringify(cc) + ')', Array.isArray(cc) && cc.length === 0);
    await openInv('R91-N1'); const msgN = await cancelUI('استلام على رصيد سالب بدون بيع بعده', 'هاني'); M('cancel message', msgN);
    const Kc = await prodBy('كونكور 5 30 حبة'), rNc = (await rcpts()).find(x => x.invoice === 'R91-N1');
    atk(2, 'S-B the cancel goes through and the balance returns EXACTLY to before the invoice (' + Kn.avail + ' → ' + Kc.avail + ')', !!(rNc && rNc.cancelled) && Kc.avail === Kn.avail && !Kc.hasLots, JSON.stringify({ msgN, Kc }));
    /* a REAL sale after the receipt still blocks, naming the item and the quantity sold after the receipt */
    await fillRcv2('كونكور 10 30 حبة', 'R91-N2', 'أوميت', { qty: '5', cost: '10', exp: '12/27', lot: 'N2' }); await confirmRcv('هاني');
    await ev(`const p=window.NOVA_DEMO.products.find(x=>/كونكور 10 30 حبة/.test(x.name)); window.novaSales.add({id:'S-R91-A',number:'R91-0002',at:new Date().toISOString(),customer:'x',customerId:'',cashier:'منى علي',payment:'cash',status:'final',subtotal:3,discount:0,vat:0,total:3,received:3,change:0,lines:[{name:p.name,barcode:p.barcode,unit:'box',unitFactor:1,price:1,qty:3,discount:0}]}); return 1`);
    await openInv('R91-N2'); const msgS = await cancelUI('محاولة إلغاء بعد بيع حقيقي', null); M('sold-after message', msgS); await shotN('91-3-sold-after');
    const rN2 = (await rcpts()).find(x => x.invoice === 'R91-N2');
    atk(2, 'S-B a REAL sale after the receipt blocks the cancel naming the item and the quantity sold after it («' + msgS.replace(/\s+/g, ' ').slice(0, 90) + '»)', /كونكور 10 30 حبة/.test(msgS) && /3/.test(msgS) && /بعد الاستلام/.test(msgS) && !(rN2 && rN2.cancelled), msgS);
  });

  /* ===== item 5: the who/approved/when line in the LIST ===== */
  await sec(4, 'S-F', async () => {
    await ev(`const k='nova-rx-receipts-v1'; const a=JSON.parse(localStorage.getItem(k)||'[]'); const mk=(i,extra)=>Object.assign({id:'RC-OLD-'+i,invoice:'OLD-'+i,supplier:'أوميت للأدوية',at:new Date(Date.now()-(i+30)*3600e3).toISOString(),date:'2026-12-0'+i,lines:[{code:'1',key:'k1',name:'بانادول 24 حبة',qty:5,cost:10,lot:'L1',expiry:'2028-01-31'},{code:'2',key:'k2',name:'فيتموتوس',qty:3,cost:20,lot:'L2',expiry:'2028-02-28'}],total:110,status:'received'},extra||{}); a.push(mk(1),mk(2,{byName:'منى علي',ap:{n:'هاني',at:new Date().toISOString()}}),mk(3,{byName:'منى علي',ap:{n:'هاني',at:new Date().toISOString()},supNew:{by:'منى علي',ap:'هاني',at:new Date().toISOString()}}),mk(4,{byName:'منى علي',ap:{n:'هاني',at:new Date().toISOString()},cancelled:{at:new Date().toISOString(),by:'منى علي',ap:'هاني',reason:'فاتورة مكررة اتسجلت بالغلط'}})); localStorage.setItem(k,JSON.stringify(a)); return a.length`);
    await tab('history'); await sleep(2200);
    const cards = await inF(() => [...document.querySelectorAll('.pur-hist-card.inv')].map(c => { const r = c.getBoundingClientRect(), w = c.querySelector('.pur-hist-who-row'), wr = w ? w.getBoundingClientRect() : null; return { n: (c.innerText.match(/(OLD|R9\d)-[A-Z0-9]+/) || [''])[0], top: r.top, bottom: r.bottom, wTop: wr ? wr.top : null, wBottom: wr ? wr.bottom : null, sw: w ? w.scrollWidth : 0, cw: w ? w.clientWidth : 0, sh: w ? w.scrollHeight : 0, ch: w ? w.clientHeight : 0, txt: w ? w.innerText.replace(/\s+/g, ' ') : '' }; }));
    M('history cards', JSON.stringify(cards.map(c => [c.n, Math.round(c.top), Math.round(c.bottom), c.wBottom && Math.round(c.wBottom)])));
    await shotN('91-5-history');
    const clipped = cards.filter(c => !c.txt || c.wBottom > c.bottom + 0.5 || c.sw > c.cw + 1);
    let ov = 0; for (let i = 0; i + 1 < cards.length; i++) if (cards[i].bottom > cards[i + 1].top + 0.5) ov++;
    atk(4, 'S-F every list row shows its who-line in full — none clipped (' + clipped.length + '/' + cards.length + '), none overlaps the next row (' + ov + ')', cards.length >= 5 && !clipped.length && ov === 0, JSON.stringify(clipped.map(c => c.n)));
    const old1 = cards.find(c => c.n === 'OLD-1');
    atk(4, 'S-F an old invoice with no approver says «اعتمدها: غير مسجّل» out loud («' + (old1 && old1.txt) + '»)', !!old1 && /اعتمدها: غير مسجّل/.test(old1.txt));
    const cur = cards.find(c => c.n === 'R91-S1');
    atk(4, 'S-F a new invoice shows who received, who approved and when («' + (cur && cur.txt) + '»)', !!cur && /استلمها: منى علي/.test(cur.txt) && /اعتمدها: هاني/.test(cur.txt) && /[\d٠-٩]/.test(cur.txt));
    atk(4, 'S-F the first invoice of a new supplier shows who created it and who approved it («' + (cur && cur.txt.slice(-60)) + '»)', !!cur && /مورد جديد: أنشأه منى علي واعتمده هاني/.test(cur.txt));
    const c4 = cards.find(c => c.n === 'OLD-4'); atk(4, 'S-F a cancelled row keeps its reason in the line', !!c4 && /فاتورة مكررة/.test(c4.txt) );
    await openInv('R91-S1'); const det = await inF(() => (document.getElementById('purHistoryDetailOverlay') || { innerText: '' }).innerText.replace(/\s+/g, ' '));
    atk(4, 'S-F the details show the same names, the time and the new-supplier creator/approver', /استلمها: منى علي/.test(det) && /اعتمدها: هاني/.test(det) && /مورد جديد: أنشأه منى علي واعتمده هاني/.test(det), det.slice(0, 300));
    await inF(() => { const o = document.getElementById('purHistoryDetailOverlay'); if (o) o.remove(); });
  });

  /* ===== item 4: an item with no purchase price — the stop stays, the price is typed on the spot with a fresh approval ===== */
  await sec(3, 'S-E', async () => {
    await inF(() => { window.NOVA_NEEDS_CATALOG = [{ id: 't-nop', code: '900002', name: 'تيست بلا سعر', stock: 5 }, { id: 't-ok', code: '900003', name: 'تيست عادي', stock: 5, price: 20 }]; });
    await ev(`localStorage.removeItem('nova-rx-purchase-cost-v1'); return 1`);
    await tab('needs'); await sleep(600); await setRows(0); await sleep(400);
    await addBySearch('تيست بلا'); await sleep(500); if (!(await rowsN())) { await page.keyboard.press('Enter'); await sleep(900); }
    const draftsN = () => ev(`return (JSON.parse(localStorage.getItem('novaPurchaseDraftsV1')||'[]')||[]).length`);
    const D0 = await draftsN(), L0 = (await logAll()).filter(x => x.kind === 'pcost').length;
    await fclick('#prepareOrderBtn'); await sleep(1000);
    const gT = () => inF(() => { const d = document.getElementById('nxOrdGate'); return d && d.open ? d.innerText.replace(/\s+/g, ' ') : ''; });
    const g1 = await gT(); M('cost dialog', g1.slice(0, 300)); await shotN('91-4-cost-dialog');
    atk(3, 'S-E the explicit stop stays and names the item («' + g1.slice(0, 70) + '»)', /تيست بلا سعر/.test(g1) && /من غير سعر|موقوف/.test(g1) && !!(await frm('#nxOrdGate [data-cost]')), g1);
    const bt = await frm('#nxOrdGate button[data-save]'); const ik = await frm('#nxOrdGate [data-cost]');
    atk(3, 'S-E the price box and «سجّل السعر» are 44px+ and clickable (' + JSON.stringify([ik && ik[3], bt && bt[3]]) + ')', !!ik && !!bt && ik[3] >= 44 && bt[3] >= 44);
    const okOff = await inF(() => { const b = document.querySelector('#nxOrdGate [data-g="ok"]'); return !!(b && b.disabled); });
    atk(3, 'S-E «كمّل جهّز الطلب» stays disabled until the price is in (no silent bypass)', okOff);
    await fclick('#nxOrdGate [data-save]'); await sleep(500);
    const emptyMsg = await inF(() => (document.querySelector('#nxOrdGate [data-msg]') || {}).innerText || '');
    atk(3, 'S-E saving an empty price is refused with a message («' + emptyMsg + '»)', /أكبر من صفر/.test(emptyMsg) && (await ev(`return localStorage.getItem('nova-rx-purchase-cost-v1')`)) === null);
    await fclick('#nxOrdGate [data-cost]'); await page.keyboard.type('15', { delay: 20 }); await fclick('#nxOrdGate [data-save]'); await sleep(1300);
    const at = await apText(); M('cost approval', at.slice(0, 300)); await shotN('91-4-cost-approval');
    atk(3, 'S-E typing a price opens a FRESH approval naming the item and the price', /تيست بلا سعر/.test(at) && /15\.00/.test(at), at);
    await apCancel(); await sleep(800);
    const m1 = await inF(() => (document.querySelector('#nxOrdGate [data-msg]') || {}).innerText || '');
    atk(3, 'S-E declining records NOTHING (no cost saved, still stopped; «' + m1.slice(0, 50) + '»)', (await ev(`return localStorage.getItem('nova-rx-purchase-cost-v1')`)) === null && await inF(() => !!document.querySelector('#nxOrdGate [data-g="ok"]').disabled));
    await fclick('#nxOrdGate [data-save]'); await sleep(1300); await apAnswer('منى علي'); const e2 = await apErr();
    atk(3, 'S-E the cashier\'s own name is refused («' + e2.slice(0, 50) + '») and nothing is saved', /غير الكاشير/.test(e2) && (await ev(`return localStorage.getItem('nova-rx-purchase-cost-v1')`)) === null);
    await apAnswer('هاني'); await sleep(1500);
    const pc = await ev(`return JSON.parse(localStorage.getItem('nova-rx-purchase-cost-v1')||'{}')`), pl = (await logAll()).filter(x => x.kind === 'pcost');
    const m2 = await inF(() => (document.querySelector('#nxOrdGate [data-msg]') || {}).innerText || ''); M('after approval', JSON.stringify({ pc, m2, log: pl[0] }));
    const rec = Object.values(pc)[0];
    atk(3, 'S-E another name approves: the price (15.00) is recorded with who typed it (منى علي), who approved it (هاني) and when', !!rec && rec.cost === 15 && rec.by === 'منى علي' && rec.ap === 'هاني' && !!Date.parse(rec.at), JSON.stringify(rec));
    atk(3, 'S-E the activity log has a «إدخال سعر شراء» line with the approver and the price (' + pl.length + ')', pl.length === L0 + 1 && pl[0].ap === 'هاني' && /15/.test(JSON.stringify(pl[0])), JSON.stringify(pl[0]));
    atk(3, 'S-E the dialog shows who typed it and who approved it («' + m2.slice(0, 80) + '»)', /منى علي/.test(m2) && /هاني/.test(m2));
    await fclick('#nxOrdGate [data-g="ok"]'); await sleep(1500);
    const ds = await inF(() => { const d = document.getElementById('localDraftDialog'); return d && d.open ? d.innerText.replace(/\s+/g, ' ') : ''; }), D1 = await draftsN();
    M('order after price', ds.slice(0, 300)); await shotN('91-4-order-continues');
    atk(3, 'S-E after the price the order CONTINUES and is prepared with it (drafts ' + D0 + '→' + D1 + '; «' + ds.slice(0, 80) + '»)', D1 === D0 + 1 && /15\.00/.test(ds), ds);
    await inF(() => { const d = document.getElementById('localDraftDialog'); if (d && d.open) { const b = d.querySelector('button'); } });
    await page.keyboard.press('Escape'); await sleep(500);
  });

  /* ===== item 1: a selling-price change from the item card needs a FRESH approval at the moment of saving ===== */
  await sec(0, 'S-D', async () => {
    await goStock('هاني'); await sleep(1500); await ensureStock(); await typeQ('بانادول ايكسترا 24'); await sleep(600);
    const PP = () => ev(`const p=window.NOVA_DEMO.products.find(x=>/بانادول ايكسترا 24 حبة/.test(x.name)); return {price:p.price,key:window.novaStock.keyOf(p),name:p.name}`);
    const P0 = await PP(); M('before', JSON.stringify(P0));
    const np = (Number(P0.price) + 1.5).toFixed(2);
    const logPrice = async () => (await logAll()).filter(x => x.kind === 'price');
    const LP0 = (await logPrice()).length;
    await openItem('بانادول ايكسترا 24 حبة'); await page.locator('.nova-ic-dialog .nx-e').first().click(); await sleep(600);
    await page.locator('#nova-ic-edit-price').fill(np); await page.locator('#nova-ic-edit-submit').click(); await sleep(800);
    if (await page.locator('#nxWhyIn').isVisible().catch(() => false)) { await page.locator('#nxWhyIn').fill('تغيير تسعيرة المورد'); await page.locator('#nxWhy button[type=submit]').click(); await sleep(1400); }
    const f1 = await apText(); M('fresh approval for the price', f1.slice(0, 400)); await shotN('91-1-price-approval');
    atk(0, 'S-D saving a new selling price opens a FRESH approval naming the item and the price change (' + P0.price + ' → ' + np + ')', /بانادول ايكسترا/.test(f1) && f1.includes(np) && /اعتماد|طازج/.test(f1), f1);
    await apAnswer('منى علي'); const e1 = await apErr(); const Pa = await PP();
    atk(0, 'S-D the cashier\'s own name is refused («' + e1.slice(0, 60) + '») and the price stays ' + P0.price, /غير الكاشير/.test(e1) && Number(Pa.price) === Number(P0.price));
    await apCancel(); await sleep(900);
    const Pb = await PP(), bn = await page.evaluate(() => [...document.querySelectorAll('.nova-ic-banner')].map(x => x.innerText.replace(/\s+/g, ' ')).join(' | '));
    atk(0, 'S-D declining the fresh approval changes NOTHING (price ' + Pb.price + ', no log line; «' + (bn.match(/تغيير السعر ما اتمّش[^.]*\./) || [''])[0].slice(0, 60) + '»)', Number(Pb.price) === Number(P0.price) && (await logPrice()).length === LP0 && /ما اتمّش|مفيش حاجة اتغيّرت/.test(bn));
    /* the data layer refuses a price change that did not take a fresh approval */
    const api = await ev(`window.__nxK.allowEdit('محاولة بدون اعتماد طازج'); const r = window.novaCatalogApi.updateItem(arg, { price: 77 }); const p=window.NOVA_DEMO.products.find(x=>/بانادول ايكسترا 24 حبة/.test(x.name)); return {ok:r&&r.ok, err:r&&r.error, price:p.price}`, P0.key);
    atk(0, 'S-D the data layer itself refuses a price change with no fresh approval (' + JSON.stringify(api) + ')', api && !api.ok && api.err === 'fresh' && Number(api.price) === Number(P0.price));
    /* retry and approve with another name */
    await page.locator('#nova-ic-edit-price').fill(np).catch(() => {}); await page.locator('#nova-ic-edit-submit').click().catch(() => {}); await sleep(800);
    if (await page.locator('#nxWhyIn').isVisible().catch(() => false)) { await page.locator('#nxWhyIn').fill('تغيير تسعيرة المورد'); await page.locator('#nxWhy button[type=submit]').click(); await sleep(1400); }
    await apAnswer('هاني'); await sleep(1800);
    const Pc = await PP(), lp = await logPrice(); M('after approval', JSON.stringify({ Pc, log: lp[0] }));
    atk(0, 'S-D another name approves: the price changes (' + P0.price + ' → ' + Pc.price + ')', Number(Pc.price) === Number(np));
    atk(0, 'S-D the log keeps who changed it (منى علي), who approved it (هاني), the price before/after and the time', lp.length === LP0 + 1 && lp[0].ap === 'هاني' && lp[0].by === 'منى علي' && /25|26|27|\d/.test(lp[0].chg || '') && String(lp[0].chg).includes(Number(P0.price).toFixed(2)) && String(lp[0].chg).includes(np) && !!lp[0].at, JSON.stringify(lp[0]));
    const ie = await ev(`return window.__nxK.itemEvents(arg).filter(r=>r.kind==='price')`, P0.key);
    atk(0, 'S-D it appears in the item\'s own log (itemEvents: ' + ie.length + ')', ie.length >= 1 && ie[ie.length - 1].ap === 'هاني' && ie[ie.length - 1].by === 'منى علي', JSON.stringify(ie.slice(-1)));
    const cardTxt = await page.evaluate(() => (document.querySelector('.nova-ic-dialog') || { innerText: '' }).innerText.replace(/\s+/g, ' '));
    M('item card text mentions approver', /هاني/.test(cardTxt));
    await shotN('91-1-after-price');
    await page.keyboard.press('Escape'); await sleep(500);
    /* put the price back (test hygiene) */
    await ev(`window.__nxK.allowEdit('تنظيف', false); return 1`);
  });

  /* ===== item 6: a REAL shift close (no flag override) ===== */
  const reenter = async () => { await routePur(); const nvx = await ev(`const b=document.getElementById('novaPurchasesNav'); const r=b.getBoundingClientRect(); return [r.left+r.width/2,r.top+r.height/2]`); await page.mouse.click(nvx[0], nvx[1]); await sleep(3200); await approve('هاني').catch(() => {}); await sleep(2200); fr = purFrame(); await tab('receive'); await sleep(900); rf = page.frames().find(f => /embed=receiving/.test(f.url())); };
  await sec(5, 'S-G', async () => {
    const ready = () => ev(`const r=window.novaShiftReady&&window.novaShiftReady(); return r?{ok:r.ok,open:r.open,name:r.name}:null`);
    const r0 = await ready(); atk(5, 'S-G before: the shift is open with a named cashier (' + JSON.stringify(r0) + ')', r0 && r0.ok === true);
    const shiftsBefore = await ev(`return JSON.parse(localStorage.getItem('nova-rx-shift-closings-v1')||'[]').length`);
    await page.locator('[data-page="shift"]').first().click(); await sleep(2200);
    await page.locator('#novaSaUser').fill('هاني').catch(() => {}); await page.getByRole('button', { name: 'موافقة' }).first().click({ timeout: 1500 }).catch(() => {}); await sleep(1200);
    await page.locator('#novaShiftCount').fill('500'); await sleep(400);
    if (await page.locator('#novaShiftNote').isVisible().catch(() => false)) await page.locator('#novaShiftNote').fill('اختبار إقفال وردية حقيقي');
    await shotN('91-6-shift-before-close');
    await page.locator('#novaShiftDo').click(); await sleep(1800);
    const msgC = await ev(`return (document.getElementById('novaShiftMsg')||{}).innerText||''`);
    const r1 = await ready(), sc = await ev(`return JSON.parse(localStorage.getItem('nova-rx-shift-closings-v1')||'[]').length`);
    M('after close', JSON.stringify({ r1, sc, msgC }));
    atk(5, 'S-G the shift is REALLY closed through the screen: a closing record was written (' + shiftsBefore + ' → ' + sc + ') and the shift is no longer ready (' + JSON.stringify(r1) + '; «' + msgC.slice(0, 50) + '»)', sc === shiftsBefore + 1 && r1 && r1.ok === false, msgC);
    const real = await ev(`return String(window.novaShiftReady).indexOf('__sr')<0 && !window.__sr`);
    atk(5, 'S-G nothing was overridden in the page: novaShiftReady is the app\'s own function', real === true);
    await shotN('91-6-shift-closed');
    /* orders: prepare stops */
    await ev(`localStorage.removeItem('nova-rx-purchase-cost-v1'); return 1`);
    await reenter();
    await tab('needs'); await sleep(600); await setRows(0); await addBySearch('تيست عادي'); await sleep(500);
    const DR0 = await ev(`return (JSON.parse(localStorage.getItem('novaPurchaseDraftsV1')||'[]')||[]).length`);
    await fclick('#prepareOrderBtn'); await sleep(1000);
    const gS = await inF(() => { const d = document.getElementById('nxOrdGate'); return d && d.open ? d.innerText.replace(/\s+/g, ' ') : ''; }); await shotN('91-6-order-stopped');
    atk(5, 'S-G closed shift: preparing the order stops with a clear message («' + gS.slice(0, 80) + '») and no draft is made', /وردية/.test(gS) && (await ev(`return (JSON.parse(localStorage.getItem('novaPurchaseDraftsV1')||'[]')||[]).length`)) === DR0, gS);
    await inF(() => { const d = document.getElementById('nxOrdGate'); if (d) { const b = d.querySelector('[data-g]'); if (b) b.click(); } }); await sleep(500);
    /* cancel an invoice: stops */
    const rc0 = await rcpts(); const target = rc0.find(x => x.invoice === 'R91-S1');
    await openInv('R91-S1'); const msgX = await cancelUI('محاولة والوردية مقفولة', null); await shotN('91-6-cancel-stopped');
    atk(5, 'S-G closed shift: «إلغاء الفاتورة» stops with a clear message («' + msgX.replace(/\s+/g, ' ').slice(0, 70) + '») and the invoice stays', /وردية/.test(msgX) && !((await rcpts()).find(x => x.invoice === 'R91-S1') || {}).cancelled, msgX);
    /* receive: stops */
    const nR = (await rcpts()).length;
    await fillRcv2('بانادول', 'R91-SH', 'أوميت', { qty: '2', cost: '10', exp: '12/27', lot: 'SH' }); await rcl('#rcvOk'); await sleep(1500); await rdlgBtn('استلم'); await sleep(1300);
    const msgR = await rf.evaluate(() => (document.getElementById('rcvMsg') || {}).innerText || ''), apOpen = !!(await apDlg());
    await apCancel().catch(() => {});
    atk(5, 'S-G closed shift: confirming a receipt does NOT execute and says why («' + msgR.slice(0, 70) + '»; receipts ' + nR + ' → ' + (await rcpts()).length + ', no approval dialog: ' + !apOpen + ')', (await rcpts()).length === nR && /وردية/.test(msgR) && !apOpen, msgR);
    await shotN('91-6-receive-stopped');
    /* reopen through the real dialog */
    await page.locator('[data-page="sale"]').first().click(); await sleep(1500);
    await page.getByRole('button', { name: 'افتح الوردية' }).first().click(); await sleep(700);
    await page.locator('.nso-amt').fill('500'); await page.locator('#nsoWho').fill('منى علي'); await page.locator('.nso-actions button[type=submit]').click(); await sleep(3200);
    const r2 = await ready(); atk(5, 'S-G reopened through the screen: the shift is ready again (' + JSON.stringify(r2) + ')', r2 && r2.ok === true);
    /* everything works again */
    await reenter();
    await tab('needs'); await sleep(600); await setRows(0); await addBySearch('تيست عادي'); await sleep(500);
    await fclick('#prepareOrderBtn'); await sleep(1300);
    const DR1 = await ev(`return (JSON.parse(localStorage.getItem('novaPurchaseDraftsV1')||'[]')||[]).length`), dlgOpen = await inF(() => { const x = document.getElementById('localDraftDialog'); return x && x.open ? x.innerText.replace(/\s+/g, ' ').slice(0, 90) : ''; }), gateOpen = await inF(() => { const x = document.getElementById('nxOrdGate'); return !!(x && x.open); });
    atk(5, 'S-G shift open again: the order is prepared — no stop dialog, the prepared-order dialog shows («' + dlgOpen + '»), drafts ' + DR0 + ' → ' + DR1, /اتجهّزت|اتحدّثت|مسودة/.test(dlgOpen) && !gateOpen);
    await page.keyboard.press('Escape'); await sleep(400); await inF(() => { for (const x of document.querySelectorAll('dialog[open]')) { try { x.close(); } catch (e) {} } }); await sleep(300);
    await fillRcv2('بانادول', 'R91-OK', 'أوميت', { qty: '2', cost: '10', exp: '12/27', lot: 'OK1' }); await confirmRcv('هاني');
    atk(5, 'S-G shift open again: the receipt executes (receipts ' + nR + ' → ' + (await rcpts()).length + ')', (await rcpts()).length === nR + 1);
    await openInv('R91-S1'); const msgY = await cancelUI('إلغاء بعد فتح الوردية', 'هاني');
    atk(5, 'S-G shift open again: the cancel executes («' + msgY.replace(/\s+/g, ' ').slice(0, 60) + '»)', !!((await rcpts()).find(x => x.invoice === 'R91-S1') || {}).cancelled, msgY);
  });
}
console.log('console errors:', JSON.stringify(errors.slice(0, 3)));
const bad = A.flat().filter(x => !x).length; console.log(bad ? `FAIL ${bad}` : 'ALL PASS ' + A.flat().length); await browser.close(); process.exit(bad ? 1 : 0);
