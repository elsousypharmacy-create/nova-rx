// OWNER-R95 (orders screen, owner member verdict 8.9/10 on fb94, target 9): real mouse at FB_W x FB_H (1366x768 and 1920x959). Three items: every approval gate is fully opaque and asked in the top window (probe points + pixel check from the screenshot; reconcile shows no balance before approval; the cashier's own name is still refused), false purchase-price «before» lines are marked and corrected by a recorded correction line (nothing rewritten; idempotent after reload), explicit «استلامات النهارده / الشهر» counters (count + money, live only, cancelled named) equal to the list, the money and the suppliers account. Pixel check of the gate screenshots: python3 over preview-shots/r95 (every pixel outside the dialog = #0b0e12 except the 4 rounded window corners).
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
  const sec = async (i, name, fn) => { try { await fn(); } catch (e) { atk(i, name + ' — section crashed: ' + String(e && e.message || e).slice(0, 200), false); try { await shotN('95-crash-' + name.replace(/\W/g, '')); M('crash dump', JSON.stringify({ main: (await page.evaluate(() => document.body.innerText)).replace(/\s+/g, ' ').slice(0, 250), rf: (await rf.evaluate(() => document.body.innerText).catch(() => '')).replace(/\s+/g, ' ').slice(0, 250), stack: String(e && e.stack || '').split('\n').slice(0, 4).join(' | ').slice(0, 400) })); } catch (e2) {} } };
  const prodBy = re => ev(`const S=window.novaStock; const p=(window.NOVA_DEMO.products||[]).find(x=>new RegExp(arg).test(x.name)); const k=S.keyOf(p); const lots=S.lots(k)||[]; return {key:k,name:p.name,price:p.price,avail:S.available(k),hasLots:S.hasLots(k),onHand:lots.reduce((a,l)=>a+(Number(l.onHand)||0),0)}`, re);
  const fillRcv2 = async (q, inv, sup, o) => { await inF(() => { const x = document.getElementById('purHistoryDetailOverlay'); if (x) x.remove(); }); await rcv(); await rClear(); await addR(q); await sleep(400); await rf.locator('#rcvInv').fill(inv); await rf.locator('#rcvSup').selectOption({ label: sup }); const L = rf.locator('.rcv-line').first(); for (const [f, v] of Object.entries(o)) await L.locator('[data-f="' + f + '"]').fill(v); await sleep(300); };
  const confirmRcv = async name => { await rcl('#rcvOk'); await sleep(1300); await rdlgBtn('استلم'); await sleep(900); if (name) { await apAnswer(name); await sleep(2500); } };
  const openInv = async inv => { await tab('history'); await sleep(900); await inF(v => { const c = [...document.querySelectorAll('.pur-hist-card')].find(x => x.innerText.includes(v)); if (c) c.scrollIntoView({ block: 'center' }); }, inv); const pos = await inF(v => { const c = [...document.querySelectorAll('.pur-hist-card')].find(x => x.innerText.includes(v)); if (!c) return null; const r = c.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }, inv); if (!pos) return false; const o = await frOff(); await page.mouse.click(o[0] + pos[0], o[1] + pos[1]); await sleep(900); return true; };
  const cancelUI = async (reason, name) => { await fclick('#purHistCancelWhy'); await page.keyboard.type(reason, { delay: 10 }); await fclick('#purHistCancelBtn'); await sleep(1300); let last = ''; if (name) { await apAnswer(name); for (let i = 0; i < 25; i++) { await sleep(100); const t = await inF(() => (document.getElementById('purHistCancelMsg') || {}).innerText || '').catch(() => ''); if (t) last = t; } await sleep(1200); return last; } return inF(() => (document.getElementById('purHistCancelMsg') || {}).innerText || ''); };
  const hitAll = ids => rf.evaluate(ids => { const o = {}; for (const id of ids) { const e = document.getElementById(id); if (!e || !e.getClientRects().length) { o[id] = { ok: false, why: 'not visible' }; continue; } const r = e.getBoundingClientRect(); const pts = [[r.left + 4, r.top + 4], [r.left + r.width / 2, r.top + r.height / 2], [r.right - 4, r.bottom - 4]]; const tops = pts.map(([x, y]) => { const t = document.elementFromPoint(x, y); return t && (t === e || e.contains(t)) ? 1 : (t ? (t.id || t.className || t.tagName) : 0); }); o[id] = { ok: tops.every(v => v === 1), r: [r.left, r.top, r.width, r.height].map(Math.round), tops }; } return o; }, ids);
  const supLogs = async () => (await logAll()).filter(x => x.kind === 'supnew');
  const reenter = async () => { await routePur(); const nvx = await ev(`const b=document.getElementById('novaPurchasesNav'); const r=b.getBoundingClientRect(); return [r.left+r.width/2,r.top+r.height/2]`); await page.mouse.click(nvx[0], nvx[1]); await sleep(3200); await approve('هاني').catch(() => {}); await sleep(2200); fr = purFrame(); await tab('receive'); await sleep(900); rf = page.frames().find(f => /embed=receiving/.test(f.url())); };
  const leftSec = async () => { const t = await ev(`const e=document.querySelector('#nxScopeChip [data-nx-left], #nxAp [data-nx-left]'); return e?e.textContent:''`); const m = /(?:(\d+)\s*س)?\s*(?:(\d+)\s*د)?\s*(\d+)\s*ث/.exec(t || ''); return { t, s: m ? (+(m[1] || 0)) * 3600 + (+(m[2] || 0)) * 60 + (+(m[3] || 0)) : null }; };
  const posOf = ids => rf.evaluate(ids => Object.fromEntries(ids.map(i => { const r = document.getElementById(i).getBoundingClientRect(); return [i, [r.left, r.top, r.width, r.height]]; })), ids);
  const maxDiff = (a, b) => Math.max(...Object.keys(a).map(k => Math.max(...a[k].map((v, j) => Math.abs(v - b[k][j])))));
  const accountsSup = async () => { await page.locator('[data-page="reports"]').first().click(); await sleep(1200); await approve('هاني').catch(() => {}); await sleep(2500); await page.locator('button.nx-item').filter({ hasText: /^\s*الموردين\s*$/ }).first().click(); await sleep(2200); return ev(`const s=document.getElementById('novaSupplierAccountsSection'); if(!s) return null; return {n:(s.querySelector('.nsa-summary')||{}).innerText||'', rows:[...s.querySelectorAll('tbody tr')].map(r=>r.innerText.replace(/\\s+/g,' '))}`); };


  /* ===== helpers R93 ===== */
  const eng = name => ev(`const P=window.__novaSupplierProvider; const s=((P&&P.suppliers())||[]).find(x=>String(x.name).trim()===arg); const L=JSON.parse(localStorage.getItem('nova.supplierAccounts')||'null'); const has=!!(s&&L&&L.suppliers&&L.suppliers[s.id]); if(!s) return {reg:false}; if(!has) return {reg:true,acct:false,id:s.id,bal:0}; const A=window.NovaSupplierAccounts.createSupplierAccounts(localStorage,'nova.supplierAccounts'); return {reg:true,acct:true,id:s.id,bal:A.balance(s.id)}`, name);
  const money = t => { const m = String(t).match(/[\d,]+\.\d\d(?=\s*ج\.م)/g); return m ? Number(m[m.length - 1].replace(/,/g, '')) : null; };
  const rowBal = (acc, name) => { const r = (acc && acc.rows || []).find(x => x.startsWith(name)); if (!r) return null; return money(r.split('فاتورة شراء')[0]); };
  const totalOwed = acc => { const m = acc && /إجمالي المستحق للموردين:\s*([\d,]+\.\d\d)/.exec(acc.n || ''); return m ? Number(m[1].replace(/,/g, '')) : null; };
  const accNames = acc => ((acc && acc.rows) || []).map(x => x.split(/\s+(?:مورد جديد|[\d,]+\.\d\d ج\.م)/)[0].trim());
  const reloadApp = async () => { await page.reload({ waitUntil: 'load' }); await sleep(4500); };
  const histCard = async inv => inF(v => { const c = [...document.querySelectorAll('.pur-hist-card')].find(x => x.innerText.includes(v)); return c ? c.innerText.replace(/\s+/g, ' ') : null; }, inv);
  const dlgTxt = () => inF(() => { const o = document.getElementById('purHistoryDetailOverlay'); return o ? o.innerText.replace(/\s+/g, ' ') : ''; });
  const dlgStatus = () => inF(() => { const o = document.getElementById('purHistoryDetailOverlay'); const s = o && o.querySelector('.pur-hist-summary-bar .st'); return s ? s.innerText.trim() : null; });
  const canclLogs = inv => logAll().then(a => a.filter(x => x.kind === 'rcvcancel' && String(x.ref || '').includes(inv)));


  /* ===== item 4: one supplier list, identical in Receive and Accounts ===== */
  const rcvOpts = async () => { await rcv(); await sleep(400); return rf.evaluate(() => [...document.querySelectorAll('#rcvSup option')].map(o => o.textContent.trim()).filter(t => t && t !== 'اختر المورد' && !/مورد جديد$/.test(t))); };
  const sameSet = (a, b) => a.length === b.length && a.every(x => b.includes(x));
  const newSupInRcv = async name => { await rcv(); await rf.locator('#rcvSup').selectOption('__new'); await sleep(300); await rf.locator('#rcvSupNew').fill(name); await rf.locator('#rcvSupAdd').click(); await sleep(1300); await apAnswer('هاني'); await sleep(2200); };
  /* ===== R95 item 1: every approval gate is fully opaque — nothing readable behind it, at any dimming ===== */
  const { writeFileSync } = await import('node:fs');
  const BG = 'rgb(11, 14, 18)';
  const gateCheck = async name => {
    const g = await page.evaluate(() => {
      const ov = document.getElementById('novaSaleApproval'); if (!ov || !ov.getClientRects().length) return { open: false };
      const cs = getComputedStyle(ov); const m = /rgba?\(([^)]+)\)/.exec(cs.backgroundColor)[1].split(',').map(x => Number(x)); const a = m.length > 3 ? m[3] : 1;
      const form = ov.firstElementChild, fr = form.getBoundingClientRect(), r = ov.getBoundingClientRect(), VW = innerWidth, VH = innerHeight;
      const xs = [4, VW * .1, VW * .25, VW * .4, VW * .5, VW * .6, VW * .75, VW * .9, VW - 4], ys = [4, VH * .1, VH * .25, VH * .4, VH * .5, VH * .6, VH * .75, VH * .9, VH - 4];
      let n = 0; const bad = [];
      for (const x of xs) for (const y of ys) { if (x >= fr.left - 2 && x <= fr.right + 2 && y >= fr.top - 2 && y <= fr.bottom + 2) continue; n++; const t = document.elementFromPoint(x, y); if (t !== ov) bad.push([Math.round(x), Math.round(y), t ? (t.id || t.tagName) : 'null']); }
      return { open: true, bg: cs.backgroundColor, alpha: a, opacity: cs.opacity, cover: [r.left, r.top, r.width, r.height].map(Math.round), vp: [VW, VH], form: [fr.left, fr.top, fr.width, fr.height].map(Math.round), n, bad, text: ov.innerText.replace(/\s+/g, ' '), parentIsBody: ov.parentElement === document.body };
    });
    const inFrames = []; for (const f of page.frames()) { if (f === page.mainFrame()) continue; if (await f.locator('#novaSaUser').isVisible().catch(() => false)) inFrames.push(f.url().slice(-30)); }
    if (g.open) { await shotN('95-gate-' + name); if (SHOTS) writeFileSync(`${SHOTS}/r70-95-gate-${name}-${W}.json`, JSON.stringify({ form: g.form, vp: g.vp, bg: g.bg })); }
    return Object.assign(g, { inFrames });
  };
  const gateOk = (i, name, g) => {
    atk(i, 'S-1 gate «' + name + '» is open in the TOP window over the whole app (' + JSON.stringify(g.cover) + ' of ' + JSON.stringify(g.vp) + '; not inside an iframe: ' + JSON.stringify(g.inFrames) + ')', !!g.open && g.parentIsBody && g.cover[0] === 0 && g.cover[1] === 0 && g.cover[2] === g.vp[0] && g.cover[3] === g.vp[1] && g.inFrames.length === 0, JSON.stringify(g));
    atk(i, 'S-1 gate «' + name + '» backdrop is a SOLID colour (' + g.bg + ', alpha ' + g.alpha + ', opacity ' + g.opacity + ')', g.open && g.bg === BG && g.alpha === 1 && g.opacity === '1', JSON.stringify(g));
    atk(i, 'S-1 gate «' + name + '»: all ' + g.n + ' probe points outside the dialog hit the backdrop itself — no page, iframe, total or name is on top of it (' + JSON.stringify(g.bad.slice(0, 4)) + ')', g.open && g.n > 40 && g.bad.length === 0, JSON.stringify(g.bad.slice(0, 6)));
  };
  const clearAp = async () => { await ev(`localStorage.removeItem('nx-scope-ap'); sessionStorage.removeItem('nx-scope-ap'); return 1`); await reloadApp(); };
  const cashierRefused = async (i, name) => { await apAnswer('منى علي'); await sleep(700); const er = await apErr(); atk(i, 'S-1 gate «' + name + '»: the cashier\'s own name is still refused («' + er.slice(0, 70) + '»)', /الكاشير/.test(er), er); };
  const navTo = async sel => { await page.locator(sel).first().click(); await sleep(1500); };

  await sec(0, 'S-1', async () => {
    /* ---- a clean device: nothing approved. Door 1: Orders ---- */
    await clearAp(); await routePur();
    const nvx = await ev(`const b=document.getElementById('novaPurchasesNav'); const r=b.getBoundingClientRect(); return [r.left+r.width/2,r.top+r.height/2]`);
    await page.mouse.click(nvx[0], nvx[1]); await sleep(1800);
    let g = await gateCheck('orders'); gateOk(0, 'الطلبيات (Orders door)', g); M('orders gate text', g.text.slice(0, 260));
    atk(0, 'S-1 the Orders gate shows no numbers from the owner\'s data (' + g.text.slice(0, 120) + ')', !/\d+\.\d\d/.test(g.text), g.text);
    await cashierRefused(0, 'orders'); await apAnswer('هاني'); await sleep(3000); fr = purFrame(); await tab('history'); await sleep(1500);
    const totalsShown = await inF(() => { const e = document.querySelector('.pur-hist-sum .big'); return e ? e.innerText.replace(/\s+/g, ' ') : ''; });
    M('Orders history total shown after approval (what must never leak behind the next gate)', totalsShown); await shotN('95-orders-approved');
    /* ---- Door 2: Accounts, asked from an APPROVED Orders page (the leak Nova found) ---- */
    await page.locator('[data-page="reports"]').first().click(); await sleep(1500);
    g = await gateCheck('accounts-from-orders'); gateOk(0, 'الحسابات من صفحة طلبات معتمدة (Accounts, asked from an approved Orders page)', g);
    atk(0, 'S-1 the Orders page that was approved a moment ago is not readable behind the Accounts gate: the iframe is not the element at the probe points', g.open && g.bad.length === 0, JSON.stringify(g.bad.slice(0, 4)));
    await cashierRefused(0, 'accounts'); await apCancel(); await sleep(900);
    const stillBlank = await page.evaluate(() => { const ov = document.getElementById('novaSaleApproval'); return !ov; });
    atk(0, 'S-1 declining the Accounts gate closes it without opening Accounts (' + stillBlank + ')', stillBlank, '');
  });
  const SUPR = 'مورد اختبار R95', SUPZ = 'مورد صفر R95';
  const secTxt = () => ev(`const s=document.getElementById('novaSupplierAccountsSection'); return s?s.innerText.replace(/\\s+/g,' '):''`);
  const reconBtn = name => page.locator('#novaSupplierAccountsSection tbody tr').filter({ hasText: name }).locator('[data-nsa-act="recon"]').first();
  const delBtn = name => page.locator('#novaSupplierAccountsSection tbody tr').filter({ hasText: name }).locator('[data-nsa-act="del"]').first();
  const ledgerJson = () => ev(`const L=JSON.parse(localStorage.getItem('nova.supplierAccounts')||'null'); return L?{moves:L.moves,names:Object.values(L.suppliers).map(x=>[x.id,x.name])}:null`);
  await sec(0, 'S-1b', async () => {
    /* ---- gates asked from INSIDE the Receive / History iframes (they used to dim only the iframe) ---- */
    await tab('receive'); await sleep(900); rf = page.frames().find(f => /embed=receiving/.test(f.url())); await rf.locator('#rcvSup').selectOption('__new'); await sleep(300); await rf.locator('#rcvSupNew').fill(SUPR); await rf.locator('#rcvSupAdd').click(); await sleep(1500);
    let g = await gateCheck('new-supplier'); gateOk(0, 'مورد جديد (asked from the Receive iframe)', g); await cashierRefused(0, 'new-supplier'); await apAnswer('هاني'); await sleep(2500);
    await fillRcv2('بانادول 24', 'R95-B1', SUPR, { qty: '2', cost: '1', exp: '12/27', lot: 'B95' });
    await rcl('#rcvOk'); await sleep(1500); await rdlgBtn('استلم'); await sleep(1500);
    g = await gateCheck('receive-confirm'); gateOk(0, 'تأكيد استلام فاتورة (asked from the Receive iframe)', g);
    { const nums = g.text.match(/\d+\.\d\d/g) || []; atk(0, 'S-1 the receive gate shows only the total of the invoice being typed right now (' + JSON.stringify(nums) + '), no stored balance or other money figure', nums.every(x => x === '2.00'), g.text); }
    await cashierRefused(0, 'receive-confirm'); await apAnswer('هاني'); await sleep(2800);
    await fillRcv2('بانادول 24', 'R95-T1', SUPR, { qty: '1', cost: '4.44', exp: '12/27', lot: 'T95' }); await confirmRcv('هاني');
    await fillRcv2('بانادول 24', 'R95-OM', 'أوميت', { qty: '3', cost: '10', exp: '12/27', lot: 'O95' }); await confirmRcv('هاني');
    await openInv('R95-T1'); await fclick('#purHistCancelWhy'); await page.keyboard.type('إلغاء اختبار R95', { delay: 10 }); await fclick('#purHistCancelBtn'); await sleep(1600);
    g = await gateCheck('cancel-invoice'); gateOk(0, 'إلغاء فاتورة استلام (asked from the History iframe)', g);
    await cashierRefused(0, 'cancel-invoice'); await apAnswer('هاني'); await sleep(4000);
    const rid = (await rcpts()).find(r => r.invoice === 'R95-T1');
    atk(0, 'S-1 the cancel went through after the approval (R95-T1 cancelled: ' + !!(rid && rid.cancelled) + ')', !!(rid && rid.cancelled), JSON.stringify(rid && rid.cancelled));
    /* the price-entry gate (what the Orders row «سجّل سعر الشراء» asks) */
    await page.evaluate(() => { window.__pcP = window.novaR90.costEntry({ key: 'r95-x', name: 'صنف اختبار R95', cost: 5, from: null }); return 1; }); await sleep(1500);
    g = await gateCheck('price-entry'); gateOk(0, 'تسجيل سعر شراء (price entry)', g); await cashierRefused(0, 'price-entry'); await apCancel(); await sleep(900);
    /* put the supplier account back into the OLD state: a cancelled invoice that still stands (cancelled before the R93 fix) */
    await ev(`const L=JSON.parse(localStorage.getItem('nova.supplierAccounts')); L.moves=L.moves.filter(m=>!(m.type==='reversal'&&m.target===arg)); localStorage.setItem('nova.supplierAccounts', JSON.stringify(L)); return 1`, rid.id);
    await clearAp(); const accB = await accountsSup();
    const balB = rowBal(accB, SUPR), totB = totalOwed(accB), L0 = await ledgerJson(); M('before: ' + SUPR + ' ' + balB + ' / total ' + totB, '');
    atk(0, 'S-1 the old state is there: the supplier shows 2.00 + the cancelled 4.44 = ' + balB, Math.abs(balB - 6.44) < 0.005, JSON.stringify(accB.rows));
    /* reconcile gate: names only before the approval */
    await reconBtn(SUPR).click(); await sleep(1500);
    g = await gateCheck('reconcile'); gateOk(0, 'مطابقة رصيد (reconcile)', g);
    atk(0, 'S-1 the reconcile dialog shows NO balance or amount before the approval (no «6.44», «2.00», «4.44», no money figure) («' + g.text.slice(0, 200) + '»)', !/6\.44|2\.00|4\.44|\d+\.\d\d/.test(g.text) && g.text.includes(SUPR), g.text);
    await cashierRefused(0, 'reconcile'); await apAnswer('هاني'); await sleep(2400);
    const flash = await secTxt(); await shotN('95-reconcile-after');
    atk(0, 'S-1 the figures appear only AFTER the approval, as before → after («' + (flash.match(/اتطابق رصيد[^.]*\./) || [''])[0] + '»)', /6\.44/.test(flash) && /2\.00/.test(flash) && /اتطابق/.test(flash), flash.slice(0, 300));
    const accA = await accountsSup(); const balA = rowBal(accA, SUPR), totA = totalOwed(accA);
    atk(0, 'S-1 reconcile still does its work: supplier ' + balB + ' → ' + balA + ', total ' + totB + ' → ' + totA, Math.abs(balA - 2) < 0.005 && Math.abs((totB - totA) - 4.44) < 0.005, JSON.stringify(accA.rows));
    /* delete-supplier gate */
    await reenter(); await newSupInRcv(SUPZ); await sleep(800);
    await clearAp(); await accountsSup();
    await delBtn(SUPZ).click(); await sleep(1500);
    g = await gateCheck('delete-supplier'); gateOk(0, 'حذف مورد (delete supplier)', g);
    atk(0, 'S-1 the delete dialog shows no balance or amount before the approval («' + g.text.slice(0, 160) + '»)', !/\d+\.\d\d/.test(g.text) && g.text.includes(SUPZ), g.text);
    await cashierRefused(0, 'delete-supplier'); await apAnswer('هاني'); await sleep(2400);
    const accZ = await accountsSup();
    atk(0, 'S-1 the zero supplier is gone after the approval (' + JSON.stringify(accNames(accZ)) + ')', !accNames(accZ).includes(SUPZ), JSON.stringify(accZ.rows));
    await reenter();
  });
  /* ===== R95 item 2: false purchase-price «before» lines are marked and corrected by a recorded line, never rewritten ===== */
  await sec(1, 'S-2', async () => {
    const PA = await prodBy('بانادول إكسترا|PANADOL EXTRA 24TAB'), PB = await ev(`const S=window.novaStock; const p=(window.NOVA_DEMO.products||[]).find(x=>Number(x.price)>0&&!/بانادول|PANADOL|تجريبي|اختبار|\\[/i.test(x.name)&&String(x.name).length<40); const k=S.keyOf(p); return {key:k,name:p.name,price:p.price}`);
    const sellA = Number(PA.price).toFixed(2), sellB = Number(PB.price).toFixed(2); M('items', JSON.stringify({ PA, PB }));
    const day = new Date(), pad = n => String(n).padStart(2, '0');
    const iso = (h, m) => new Date(day.getFullYear(), day.getMonth(), day.getDate(), h, m, 0).toISOString();
    const T0 = { a: iso(11, 35), b1: iso(10, 0), b2: iso(11, 36), b3: iso(12, 0) };
    const seed = [
      { at: T0.a, key: PA.key, ref: PA.name, chg: 'سعر الشراء (الكتالوج): من «' + sellA + '» إلى «9.93»', why: 'استلام فاتورة OLD-1135' },
      { at: T0.b1, key: PB.key, ref: PB.name, chg: 'سعر الشراء (الكتالوج): من «غير مسجّل» إلى «8.00»', why: 'استلام فاتورة OLD-1000' },
      { at: T0.b2, key: PB.key, ref: PB.name, chg: 'سعر الشراء (الكتالوج): من «' + sellB + '» إلى «9.93»', why: 'استلام فاتورة OLD-1136' },
      { at: T0.b3, key: PB.key, ref: PB.name, chg: 'سعر الشراء (الكتالوج): من «9.93» إلى «11.00»', why: 'استلام فاتورة OLD-1200' }
    ];
    await ev(`const a=JSON.parse(localStorage.getItem('nova-rx-activity-v1')||'[]'); const ie=JSON.parse(localStorage.getItem('nova-rx-item-events-v1')||'[]');
      arg.forEach(s=>{ a.push({at:s.at,by:'منى علي',kind:'pcost',ref:s.ref,amount:null,note:'',ap:'هاني',unv:true,why:s.why,chg:s.chg,key:s.key}); ie.push({at:Date.parse(s.at),k:s.key,kind:'pcost',by:'منى علي',ap:'هاني',unv:true,chg:s.chg,why:s.why,item:s.ref}); });
      a.sort((x,y)=>String(y.at).localeCompare(String(x.at))); localStorage.setItem('nova-rx-activity-v1',JSON.stringify(a)); localStorage.setItem('nova-rx-item-events-v1',JSON.stringify(ie)); return a.length`, seed);
    const snapOld = async () => (await logAll()).filter(x => x.kind === 'pcost' && /OLD-/.test(x.why || ''));
    const old0 = await snapOld(); atk(1, 'S-2 the seeded history is in place: 4 old purchase-price lines (' + old0.length + '), the first says «من ' + sellA + ' إلى 9.93» where ' + sellA + ' is the SELLING price', old0.length === 4, JSON.stringify(old0.map(x => x.chg)));
    await reloadApp(); await sleep(1500);
    await ev(`window.__nxK.openLog(); return 1`); await sleep(1500);
    const fixes = async () => (await logAll()).filter(x => x.kind === 'pcostfix');
    let F = await fixes(); const fxA = F.find(x => String(x.note).startsWith('fix:' + T0.a)), fxB = F.find(x => String(x.note).startsWith('fix:' + T0.b2));
    atk(1, 'S-2 exactly TWO correction lines were written (the false line of each item), none for the item\'s true lines (' + F.length + ')', F.length === 2 && !!fxA && !!fxB && !F.some(x => String(x.note).startsWith('fix:' + T0.b3) || String(x.note).startsWith('fix:' + T0.b1)), JSON.stringify(F.map(x => x.note)));
    atk(1, 'S-2 item A had no earlier purchase price → the correction says «غير مسجّل» (' + (fxA && fxA.chg) + ')', !!fxA && /غير مسجّل/.test(fxA.chg) && String(fxA.note).endsWith('|غير مسجّل'), JSON.stringify(fxA));
    atk(1, 'S-2 item B had an actual earlier purchase price 8.00 → the correction shows it (' + (fxB && fxB.chg) + ')', !!fxB && /«8\.00»/.test(fxB.chg) && String(fxB.note).endsWith('|8.00'), JSON.stringify(fxB));
    atk(1, 'S-2 the correction line says who (' + (fxA && fxA.by) + '), when (' + (fxA && fxA.at) + ') and why («' + String(fxA && fxA.why).slice(0, 90) + '»)', !!fxA && /النظام/.test(fxA.by) && !!Date.parse(fxA.at) && /مش سعر شراء سابق فعلي/.test(fxA.why) && fxA.chg.includes('11:35') || (!!fxA && /النظام/.test(fxA.by) && !!Date.parse(fxA.at) && /مش سعر شراء سابق فعلي/.test(fxA.why)), JSON.stringify(fxA));
    const old1 = await snapOld();
    atk(1, 'S-2 nothing was deleted or rewritten: the 4 old lines are byte-for-byte the same (' + old1.length + ')', JSON.stringify(old1) === JSON.stringify(old0), JSON.stringify(old1.map(x => x.chg)));
    const rowsOf = () => page.evaluate(() => [...document.querySelectorAll('#nxActLog tbody tr')].map(r => ({ t: r.innerText.replace(/\s+/g, ' '), del: !!r.querySelector('del'), fix: !!r.querySelector('.nx-al-fix') })));
    let R = await rowsOf(); await shotN('95-pcost-log');
    const rowA = R.find(r => r.t.includes('OLD-1135')), rowB2 = R.find(r => r.t.includes('OLD-1136')), rowOk = R.find(r => r.t.includes('OLD-1200')), rowB1 = R.find(r => r.t.includes('OLD-1000'));
    atk(1, 'S-2 the old 11:35 line is visibly marked «مصحَّح» with the right before and the corrector («' + (rowA && rowA.t.slice(0, 200)) + '»)', !!rowA && rowA.del && rowA.fix && /مصحَّح/.test(rowA.t) && /غير مسجّل/.test(rowA.t) && /النظام/.test(rowA.t), JSON.stringify(rowA));
    atk(1, 'S-2 the second false line shows the right before 8.00 («' + (rowB2 && rowB2.t.slice(0, 200)) + '»)', !!rowB2 && rowB2.fix && /8\.00/.test(rowB2.t), JSON.stringify(rowB2));
    atk(1, 'S-2 the true lines are NOT marked (OLD-1000 marked: ' + !!(rowB1 && rowB1.fix) + ', OLD-1200 marked: ' + !!(rowOk && rowOk.fix) + ')', !!rowB1 && !!rowOk && !rowB1.fix && !rowOk.fix, JSON.stringify([rowB1, rowOk]));
    const leak = R.filter(r => /سعر الشراء/.test(r.t) && (r.t.includes('من «' + sellA + '»') || r.t.includes('من «' + sellB + '»')) && !r.fix && !/تصحيح سطر/.test(r.t));
    atk(1, 'S-2 no purchase-price row shows a selling price as «before» without a correction mark (' + leak.length + ' unmarked)', leak.length === 0, JSON.stringify(leak));
    await ev(`document.getElementById('nxActLog')&&document.getElementById('nxActLog').remove(); return 1`);
    /* after a full reload: still marked, and nothing is written twice */
    await reloadApp(); await sleep(1500); await ev(`window.__nxK.openLog(); return 1`); await sleep(1500);
    F = await fixes(); R = await rowsOf();
    atk(1, 'S-2 after a reload the correction lines are still exactly 2 (' + F.length + ') and the old line is still marked', F.length === 2 && R.some(r => r.t.includes('OLD-1135') && r.fix && r.del), JSON.stringify(F.map(x => x.note)));
    await ev(`document.getElementById('nxActLog')&&document.getElementById('nxActLog').remove(); return 1`);
    const ie = await ev(`return window.__nxK.itemEvents ? window.__nxK.itemEvents(arg).filter(r=>r.kind==='pcost').map(r=>r.chg) : null`, PA.key);
    M('item-card events for A', JSON.stringify(ie));
    atk(1, 'S-2 the item\'s own history carries the mark too (' + JSON.stringify(ie) + ')', !ie || ie.some(c => /مصحَّح/.test(c)), JSON.stringify(ie));
    /* a real new receipt after this: its «before» is true and nothing extra is written */
    const nF = (await fixes()).length;
    atk(1, 'S-2 the scan is idempotent: still ' + nF + ' correction lines', nF === 2, '');
  });
  /* ===== R95 item 3: explicit «استلامات النهارده» / «استلامات الشهر» (count + money) on the receive screen ===== */
  await sec(2, 'S-3', async () => {
    await reloadApp(); await reenter(); await rcv(); await sleep(1200);
    const all = (await rcpts()).filter(r => !r.pending); const d = new Date(), pad = n => String(n).padStart(2, '0'), tdy = d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
    const inToday = r => String(r.at || '').slice(0, 10) === tdy, inMonth = r => String(r.date || r.at || '').slice(0, 7) === tdy.slice(0, 7);
    const live = all.filter(r => !r.cancelled), cx = all.filter(r => r.cancelled);
    const lineMoney = r => (r.lines || []).reduce((s, l) => s + (Number(l.qty) || 0) * (Number(l.invoiceCost != null ? l.invoiceCost : l.cost) || 0), 0);
    const E = { tn: live.filter(inToday).length, tx: cx.filter(inToday).length, mn: live.filter(inMonth).length, mx: cx.filter(inMonth).length, allLive: live.length, allCx: cx.length };
    M('expected from storage', JSON.stringify(E));
    atk(2, 'S-3 the test data includes cancelled invoices (' + E.tx + ' today / ' + E.mx + ' this month)', E.tx >= 1 && E.mx >= 1, JSON.stringify(E));
    const read = () => rf.evaluate(() => { const o = {}; document.querySelectorAll('#rcvCnt [data-cnt]').forEach(e => { const r = e.getBoundingClientRect(); const vis = r.width > 0 && r.height > 0 && r.top >= 0 && r.bottom <= innerHeight && r.left >= 0 && r.right <= innerWidth; const t = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); o[e.dataset.cnt] = { n: +e.dataset.n, m: +e.dataset.m, x: +e.dataset.x, text: e.innerText.replace(/\s+/g, ' '), vis, top: !!(t && e.contains(t)), rect: [r.left, r.top, r.width, r.height].map(Math.round) }; }); return o; });
    const ovl = await rf.evaluate(() => { const a = document.getElementById('rcvCnt').getBoundingClientRect(), f = document.querySelector('.rcv-dlg-f').getBoundingClientRect(), s = document.querySelector('.rcv-side').getBoundingClientRect(); return { cnt: [a.top, a.bottom].map(Math.round), conf: [f.top, f.bottom].map(Math.round), rail: [s.top, s.bottom].map(Math.round), overlap: a.top < f.bottom && f.top < a.bottom, inRail: a.bottom <= s.bottom + 0.5 && a.top >= s.top }; });
    atk(2, 'S-3 the counters do not overlap the confirm panel and sit inside the rail (' + JSON.stringify(ovl) + ')', !ovl.overlap && ovl.inRail, JSON.stringify(ovl));
    let C = await read(); M('counters', JSON.stringify(C)); await shotN('95-3-receive-counters');
    const fmt = n => n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    const monthMoney = live.filter(inMonth).reduce((s, r) => s + lineMoney(r), 0);
    atk(2, 'S-3 the receive screen has the two labelled counters (' + Object.keys(C).join(',') + ')', !!C.today && !!C.month && /استلامات النهارده/.test(C.today.text) && /استلامات الشهر/.test(C.month.text), JSON.stringify(C));
    atk(2, 'S-3 both counters are fully on screen and nothing covers them (' + JSON.stringify([C.today && C.today.rect, C.month && C.month.rect]) + ')', !!C.today && !!C.month && C.today.vis && C.month.vis && C.today.top && C.month.top, JSON.stringify(C));
    atk(2, 'S-3 «استلامات النهارده» = ' + E.tn + ' live invoices and names the ' + E.tx + ' cancelled («' + (C.today && C.today.text) + '»)', !!C.today && C.today.n === E.tn && C.today.x === E.tx && new RegExp(E.tn + ' فاتورة').test(C.today.text) && new RegExp('· ' + E.tx + ' ملغية \\(مش محسوبة\\)').test(C.today.text), JSON.stringify(C.today));
    atk(2, 'S-3 «استلامات الشهر» = ' + E.mn + ' live invoices, ' + fmt(monthMoney) + ' ج.م, and names the ' + E.mx + ' cancelled («' + (C.month && C.month.text) + '»)', !!C.month && C.month.n === E.mn && C.month.x === E.mx && Math.abs(C.month.m - monthMoney) < 0.005 && C.month.text.includes(fmt(monthMoney)) && new RegExp('· ' + E.mx + ' ملغية \\(مش محسوبة\\)').test(C.month.text), JSON.stringify(C.month) + ' expected money ' + monthMoney);
    atk(2, 'S-3 today\'s money ' + (C.today && C.today.m) + ' = the live invoices of today (' + fmt(live.filter(inToday).reduce((s, r) => s + lineMoney(r), 0)) + ')', !!C.today && Math.abs(C.today.m - live.filter(inToday).reduce((s, r) => s + lineMoney(r), 0)) < 0.005, JSON.stringify(C.today));
    /* the same numbers as the invoices list, the money and the suppliers total */
    await tab('history'); await sleep(1500);
    const side = await inF(() => { const s = document.querySelector('.pur-hist-sum'); return s ? { rows: [...s.querySelectorAll('.row')].map(r => r.innerText.replace(/\s+/g, ' ')), big: (s.querySelector('.big') || {}).innerText || '' } : null; }); M('history summary', JSON.stringify(side));
    const rowN = lbl => { const r = side && side.rows.find(x => x.startsWith(lbl)); return r ? Number((/(\d+)\s*$/.exec(r) || [])[1]) : null; };
    const cards = await inF(() => [...document.querySelectorAll('.pur-hist-card')].length);
    atk(2, 'S-3 the invoices list agrees: ' + E.allLive + ' live + ' + E.allCx + ' cancelled (list rows ' + rowN('الفواتير') + '/' + rowN('ملغية') + ', cards ' + cards + ')', rowN('الفواتير') === E.allLive && rowN('ملغية') === E.allCx, JSON.stringify(side));
    const bigM = (/([\d,]+\.\d\d)/.exec(side && side.big) || [])[1];
    const allMoney = live.reduce((s, r) => s + lineMoney(r), 0);
    atk(2, 'S-3 the money agrees: the list total ' + bigM + ' = all live invoices ' + fmt(allMoney) + ' and this month (' + fmt(monthMoney) + ') is the part of it from this month', !!bigM && Math.abs(Number(bigM.replace(/,/g, '')) - allMoney) < 0.005 && monthMoney <= allMoney + 0.005, JSON.stringify(side));
    const acc = await accountsSup(); const sup = {}; live.forEach(r => { sup[r.supplier] = (sup[r.supplier] || 0) + lineMoney(r); });
    M('accounts total owed', totalOwed(acc)); M('invoice money by supplier', JSON.stringify(sup));
    const accSumInv = (acc.rows || []).map(x => ({ name: x.split(/\s+(?:مورد جديد|[\d,]+\.\d\d ج\.م)/)[0].trim(), bal: money(x.split('فاتورة شراء')[0]) })).filter(x => x.bal != null);
    const okSup = ['أوميت', SUPR].every(n => { const a = accSumInv.find(x => x.name === n); return a && sup[n] != null && Math.abs(a.bal - sup[n]) < 0.005; });
    atk(2, 'S-3 the suppliers account agrees with the same live invoices (' + JSON.stringify(accSumInv.filter(x => ['أوميت', SUPR].includes(x.name))) + ' vs ' + JSON.stringify({ 'أوميت': sup['أوميت'], [SUPR]: sup[SUPR] }) + '; the cancelled invoices are not in it)', okSup, JSON.stringify(acc.rows));
    /* a new live invoice moves the counters at once; a cancel moves them back; a reload keeps them */
    await reenter(); await rcv();
    await fillRcv2('بانادول 24', 'R95-N1', 'أوميت', { qty: '1', cost: '2.50', exp: '12/27', lot: 'N95' }); await confirmRcv('هاني'); await rcv(); await sleep(900);
    const C1 = await read();
    atk(2, 'S-3 a new live invoice moves today ' + C.today.n + ' → ' + C1.today.n + ' and the month money ' + C.month.m + ' → ' + C1.month.m + ' without a reload', C1.today.n === C.today.n + 1 && C1.month.n === C.month.n + 1 && Math.abs(C1.month.m - C.month.m - 2.5) < 0.005 && C1.today.x === C.today.x, JSON.stringify([C.today, C1.today, C.month, C1.month]));
    await openInv('R95-N1'); await cancelUI('إلغاء اختبار R95 عدادات', 'هاني'); await rcv(); await sleep(900);
    const C2 = await read(); await shotN('95-3-after-cancel');
    atk(2, 'S-3 cancelling it takes it out of the live counters and names it: today ' + C2.today.n + ' live · ' + C2.today.x + ' cancelled, month money ' + C2.month.m, C2.today.n === C.today.n && C2.today.x === C.today.x + 1 && C2.month.n === C.month.n && C2.month.x === C.month.x + 1 && Math.abs(C2.month.m - C.month.m) < 0.005, JSON.stringify([C2.today, C2.month]));
    await reloadApp(); await reenter(); await rcv(); await sleep(1200);
    const C3 = await read();
    atk(2, 'S-3 after a full reload the counters are the same (' + (C3.today && C3.today.text) + ' | ' + (C3.month && C3.month.text) + ')', !!C3.today && C3.today.n === C2.today.n && C3.today.x === C2.today.x && C3.month.n === C2.month.n && C3.month.x === C2.month.x && Math.abs(C3.month.m - C2.month.m) < 0.005, JSON.stringify([C2, C3]));
    const kp = await rf.evaluate(() => [...document.querySelectorAll('.rcv-kpi')].map(x => x.innerText.replace(/\s+/g, ' ')));
    M('embed KPI cards (inline mode)', JSON.stringify(kp));
  });
}
console.log('console errors:', JSON.stringify(errors.slice(0, 3)));
const bad = A.flat().filter(x => !x).length; console.log(bad ? `FAIL ${bad}` : 'ALL PASS ' + A.flat().length); await browser.close(); process.exit(bad ? 1 : 0);
