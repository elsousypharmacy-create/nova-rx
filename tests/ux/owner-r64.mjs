// OWNER-R64 (pharmacy owner review, member 3 of 4 — «money, stock and permissions must not leak; who did what is recorded and attributed»): real mouse + real keyboard at FB_W x FB_H (1366 and 1920).
// Ten items, one block each (ONLY=n runs one). Every assert prints what it measured. Name-only approval stays temporary + marked «(غير متحقق)», each door is its own scope for 10 minutes.
// Run on the previous build (before) and on fb64r1218 (after). NOT measured here: real accounts (none exist on the preview), server delivery/import (mocked / unavailable), count commit with money values, printing hardware.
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
await page.addInitScript(() => { try { if (!sessionStorage.getItem('s')) { localStorage.clear(); sessionStorage.setItem('s', '1'); } localStorage.setItem('nova-rx-language', 'ar'); localStorage.setItem('nx-show-test', '1'); localStorage.setItem('nova-ux1212', 'on'); localStorage.setItem('nova-fullscreen', 'off'); } catch {} window.print = () => {}; window.NOVA_STOCK_PROBE = true; });
await page.goto(BASE + 'index.html#sale');
await page.waitForFunction(() => window.novaCatalog && window.novaCatalog.source === 'STOCK LIVE' && window.novaPay && window.novaSales, null, { timeout: 30000 }); await page.waitForSelector('#mainSearchInput', { state: 'visible' }); await page.waitForTimeout(1500);
await page.getByRole('button', { name: 'افتح الوردية' }).first().click(); await page.waitForTimeout(600);
await page.locator('.nso-amt').fill('500'); await page.locator('#nsoWho').fill('منى علي'); await page.locator('.nso-actions button[type=submit]').click(); await page.waitForTimeout(3200);
/* packaged fixture made with the app's own API: 3 strips per box, 19.3333 boxes on hand → the balance reads «19 علبة + 1 شريط» */
await page.evaluate(() => { const C = window.novaCatalogApi, S = window.novaStock, U = window.novaUnits; const p = C.addItem({ name: '[اختبار] صنف تغليف 30 قرص', barcode: '9900099', price: 30, pack: 'علبة' }).item; U.setPackaging(p, { stripsPerBox: 3, unitsPerStrip: 10 }); const k = S.keyOf(p), ex = new Date(Date.now() + 400 * 864e5).toISOString().slice(0, 10); S.addLot({ key: k, name: p.name, lot: 'PK', expiry: ex, qty: 20, cost: 5 }); S.adjustFraction({ key: k, lot: 'PK', expiry: ex, qty: -0.6667, cost: 5 }, 'FIX-1/f0'); }); await page.waitForTimeout(500);
const ONLY = (process.env.ONLY || '').split(',').filter(Boolean).map(Number); const run = n => !ONLY.length || ONLY.includes(n);
const A = Array.from({ length: 12 }, () => []); const atk = (i, n, c, d = '') => { A[i].push(!!c); console.log((c ? 'PASS ' : 'FAIL ') + `[item ${i + 1}] ` + n + (c || !d ? '' : '  ' + d.slice(0, 600))); };
const M = (k, v) => console.log('  MEASURED ' + k + ': ' + (typeof v === 'string' ? v : JSON.stringify(v)));
const shotN = async n => { if (SHOTS) await page.screenshot({ path: `${SHOTS}/r64-${n}-${W}.png` }); };
const sleep = ms => page.waitForTimeout(ms);
const ev = (body, arg) => page.evaluate(new Function('arg', body), arg);
const page$ = () => page.evaluate(() => document.body.dataset.activePage);
const goStock = async who => { await page.locator('[data-page="products"]').first().click(); await sleep(900); if (await page.locator('#novaSaUser').isVisible().catch(() => false)) { await page.locator('#novaSaUser').fill(who); await page.getByRole('button', { name: 'موافقة' }).first().click(); } await sleep(2200); };
const ensureStock = async () => { if ((await page$()) !== 'products') await goStock('هاني'); };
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
const closeWin = async () => { if (await dlgUp()) { await page.locator('.nova-ic-foot [data-ic-act="close"]').first().click(); await sleep(700); } };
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

const approve = async who => { await page.locator('#novaSaUser').fill(who); await page.locator('#novaSaleApproval [data-sa-ok]').click(); await sleep(1300); };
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
/* R65 (item 7): approvals now live their full 10 minutes across doors, so each block starts from a clean slate */
const clean = async () => { await ev('if(window.__nxK&&window.__nxK.lock) window.__nxK.lock(); return 1'); await sleep(400); await cancelA(); await closeWin(); };
const stockAp = async () => { await toSale(); await goStock('هاني'); await sleep(500); };

/* ---------- 1. every door is its own approval scope ---------- */
if (run(1)) {
  await clean();
  await toSale(); await goStock('هاني');
  const s0 = await sess(); M('after stock approval', s0);
  atk(0, 'the stock approval opens the stock door only (scope products, no other scope alive)', s0.scope === 'products' && (await scopeKeys()) === 'products' && s0.extra.length === 0, JSON.stringify(s0));
  const doors = [
    ['الحسابات', async () => clickDoor('reports')],
    ['الإعدادات', async () => clickDoor('settings')],
    ['الاستلام (استلام طلبية)', async () => { await page.locator('.inv-go-receive, #novaPurchasesNav').first().click(); await sleep(900); }],
    ['الأدوات (الجرد)', async () => { await page.locator('#nxMgBtn').click(); await sleep(400); await page.locator('[data-inv-tool]').first().click(); await sleep(900); }],
  ];
  for (const [nm, go] of doors) {
    await go(); const a = await dlgUpA(); const txt = await askedFor(); const sc = await scopeKeys();
    atk(0, `from the stock page «${nm}» asks its own approval (stock approval does not open it)`, a && sc === 'products', `dlg ${a} «${txt}» scopes ${sc} page ${await page$()}`);
    await cancelA(); await sleep(300);
    if ((await page$()) !== 'products') { await goStock('هاني'); }
  }
  // delivery tab is a counts-only view for everyone (decision 6); it must not widen the stock approval either
  await page.locator('#novaDlvTab').click().catch(() => {}); await sleep(1500);
  atk(0, 'opening delivery does not create any other approval', (await scopeKeys()).split(',').filter(Boolean).every(k => k === 'products'), await scopeKeys());
  // approve accounts from stock page: the stock page's approval must not turn into accounts and vice versa
  await goStock('هاني'); await clickDoor('reports'); await approve('هاني');
  const s1 = await sess(); M('after accounts approval', s1);
  atk(0, 'approving accounts opens the accounts door; the stock approval is NOT widened and (R65 item 7) stays alive for its own 10 minutes', s1.scope === 'reports' && (await scopeKeys()) === 'products,reports', JSON.stringify(s1) + await scopeKeys());
  await shotN('1-accounts');
  await clickDoor('products'); const back = await dlgUpA();
  atk(0, 'back to stock after leaving it: NO new request while the 10 minutes last (R65 item 7)', !back, await scopeKeys()); await cancelA();
  await toSale(); await clean();
  // accounts → settings, still its own ask
  await clickDoor('reports'); await approve('هاني'); await clickDoor('settings'); const a2 = await dlgUpA();
  atk(0, 'accounts approval does not open settings', a2 && (await page$()) !== 'settings', await scopeKeys()); await cancelA();
  // manual lock locks every door
  await toSale(); await goStock('هاني'); await page.locator('#nxAp button').first().click(); await sleep(1500);
  atk(0, '«قفل» locks the door at once (no approvals left, stock rows hidden)', (await scopeKeys()) === '' && (await ev('return [...document.querySelectorAll("#novaRows tr")].filter(r=>r.getClientRects().length).length')) === 0, await scopeKeys());
  await cancelA(); await toSale();
  // expiry locks, chip tells the truth
  await goStock('هاني'); const t1 = await ev('return document.getElementById("nxAp").innerText.replace(/\\s+/g," ")'); await expireScope('products'); await sleep(2600);
  atk(0, 'at expiry everything is locked and no stale chip remains', (await scopeKeys()) === '' && !(await ev('return !!document.getElementById("nxAp") && document.getElementById("nxAp").getClientRects().length>0')), t1);
  await cancelA(); await toSale();
  // reload locks every door
  await goStock('هاني'); await page.reload(); await page.waitForFunction(() => window.novaCatalog && window.novaCatalog.source === 'STOCK LIVE' && window.novaSales, null, { timeout: 30000 }); await sleep(1500);
  atk(0, 'a page reload drops every approval', (await scopeKeys()) === '', await scopeKeys());
  await page.getByRole('button', { name: 'افتح الوردية' }).first().click().catch(() => {}); await sleep(300);
}

const iconEdit = async () => { await page.locator('.nova-ic-dialog .nx-e').first().click(); await sleep(600); };
const whySubmit = async txt => { await page.locator('#nxWhyIn').fill(txt); await page.locator('#nxWhy button[type=submit]').click(); await sleep(1100); };
const logSince = async t0 => (await logAll()).filter(r => r.at >= t0);

/* ---------- 2. price / name / barcode edit: reason mandatory, data layer closed, log + movement attributed ---------- */
if (run(2)) {
  await clean();
  await home();
  // the data layer itself refuses (no token, no reason) whatever screen calls it
  const r0 = await ev('const p=window.NOVA_DEMO.products.find(x=>/فين بيبي \\(4\\)/.test(x.name)); window.__fb=[p.price,p.name,String(p.barcode)]; const res=window.novaCatalogApi.updateItem(p.id||p.barcode,{price:12.5,name:p.name+" X",barcode:"6229900360099"}); const q=window.NOVA_DEMO.products.find(x=>/فين بيبي \\(4\\)/.test(x.name)); return {res:res&&{ok:res.ok,error:res.error}, same:q.price===window.__fb[0]&&q.name===window.__fb[1]&&String(q.barcode)===window.__fb[2], was:window.__fb}'); M('direct data-layer call', r0);
  atk(1, 'a direct price/name/barcode update with no reason is refused by the data layer and nothing changes', r0.res && r0.res.ok === false && r0.same, JSON.stringify(r0));
  const n0 = (await logAll()).length; await typeQ('فين بيبي (4)'); await openItem('فين بيبي (4)'); await iconEdit();
  await page.locator('#nova-ic-edit-price').fill('12.5'); await page.locator('#nova-ic-edit-name').fill(r0.was[1] + ' — معدل'); await page.locator('#nova-ic-edit-barcode').fill('6229900360777'); await page.locator('#nova-ic-edit-submit').click(); await sleep(700);
  atk(1, 'saving price + name + barcode asks a written reason first (nothing saved yet)', await ev('return !!document.getElementById("nxWhy")') && (await ev('return window.NOVA_DEMO.products.find(x=>/فين بيبي \\(4\\)/.test(x.name)).price')) === r0.was[0]);
  await page.locator('#nxWhyIn').fill('x'); await page.locator('#nxWhy button[type=submit]').click(); await sleep(300);
  atk(1, 'a one-letter reason is refused', (await ev('return document.querySelector("#nxWhy [data-nx-err]").innerText')).length > 3);
  const t0 = new Date(Date.now() - 1000).toISOString(); await whySubmit('تصحيح بيانات من علبة المورد');
  const L = (await logSince(t0)).filter(r => r.kind === 'price' || r.kind === 'iedit'); M('log lines', L.map(r => r.kind + ':' + r.chg));
  atk(1, 'one log line per changed field (price, name, barcode), each with before → after, reason, cashier + approver', L.length >= 3 && L.every(r => r.why === 'تصحيح بيانات من علبة المورد' && r.by === 'منى علي' && r.ap === 'هاني' && /من «/.test(r.chg) && /إلى «/.test(r.chg)) && /السعر/.test(L.map(r => r.chg).join()) && /الاسم/.test(L.map(r => r.chg).join()) && /الباركود/.test(L.map(r => r.chg).join()), JSON.stringify(L));
  const tl = await timelineText(); M('movement', tl.slice(0, 420)); await shotN('2-move');
  const vis = tl.split('\n').filter(l => /تعديل/.test(l));
  atk(1, 'the movement lines say «منى علي · معتمد: هاني (غير متحقق)» for every changed field — never «بواسطة —»', vis.length >= 3 && vis.every(l => /منى علي/.test(l) && /معتمد: هاني/.test(l)) && !vis.some(l => l.split('\t')[3] === '—' || !l.split('\t')[3]), JSON.stringify(vis));
  // put price + name back (a barcode change moves the item's stock key — asked in the report, so the barcode is left as edited)
  await iconEdit(); await page.locator('#nova-ic-edit-price').fill(String(r0.was[0])); await page.locator('#nova-ic-edit-name').fill(r0.was[1]); await page.locator('#nova-ic-edit-submit').click(); await sleep(600); await whySubmit('رجوع للسعر والاسم الأصلي');
  const back = await ev('const q=window.NOVA_DEMO.products.find(x=>/فين بيبي \\(4\\)/.test(x.name)); return q.price+"|"+q.name'); M('after revert', back); await shotN('2-revert');
  atk(1, 'price and name are back after the second (reasoned) edit', back === r0.was[0] + '|' + r0.was[1], back);
  await closeWin();
}

/* ---------- 3. create with opening balance needs a reason; no-lot adjustment is a real path ---------- */
if (run(3)) {
  await clean();
  await home();
  await page.locator('#novaAddProductBtn').first().click(); await sleep(700);
  await page.locator('#novaNpName').fill('[اختبار تدقيق] صنف R64'); await page.locator('#novaNpBarcode').fill('9988770064'); await page.locator('#novaNpPrice').fill('15'); await page.locator('#novaNpQty').fill('7'); await page.locator('#novaNpExp').fill('2028-06');
  await page.locator('#novaNpOk').click(); await sleep(500);
  const err = await ev('return (document.getElementById("novaNpErr")||{}).innerText||""');
  atk(2, 'opening balance 7 with no reason is refused; the item is NOT created', /السبب|المصدر/.test(err) && !(await ev('return window.novaCatalogApi.hasCode("9988770064")')), err);
  const nz = await ev('return window.novaCatalogApi.addItem({name:"[اختبار تدقيق] مباشر",barcode:"9988770065",price:9,stock:7,expiry:"2028-06"})'); M('direct addItem with balance', nz && { ok: nz.ok, error: nz.error });
  atk(2, 'the data layer refuses an opening balance with no written source too', !(await ev('return window.novaCatalogApi.hasCode("9988770065")')), JSON.stringify(nz));
  await page.locator('#nxNpWhy').fill('جرد أول مرة R64'); const t0 = new Date(Date.now() - 1000).toISOString(); await page.locator('#novaNpOk').click(); await sleep(1300);
  const cr = (await logSince(t0)).find(r => r.kind === 'icreate'); M('create log line', cr);
  atk(2, 'creation is logged: cashier, approver, opening qty 7 + expiry + price, source', !!cr && cr.by === 'منى علي' && cr.ap === 'هاني' && /7/.test(cr.chg) && /2028-06/.test(cr.chg) && cr.why === 'جرد أول مرة R64', JSON.stringify(cr));
  // no-lot adjustment: the custom item itself, then a snapshot item that has no lots
  await ev('window.novaCatalogApi.addItem({name:"[اختبار تدقيق] صنف صفر R64",barcode:"9988770066",price:11}); return 1'); await sleep(400);
  for (const [txt, qtyIn, label] of [['صفر R64', '9', 'a created item with no opening balance'], ['فين بيبي (4)', '5', 'a snapshot item with no lots']]) {
    await typeQ(txt); await openItem(txt);
    const hasLots = await ev('return document.querySelectorAll(".nova-ic-dialog .nova-ic-sec table tbody tr").length');
    await page.locator('.nova-ic-foot .nx-padj').click(); await sleep(600);
    const nl = await ev('return !!document.getElementById("nova-ic-nl-form")'); M(label + ' lots shown / no-lot form', { hasLots, nl });
    if (nl) {
      await page.locator('#nova-ic-nl-qty').fill(qtyIn); await shotN('3-nolot');
      const t1 = new Date(Date.now() - 1000).toISOString(); await page.locator('#nova-ic-nl-submit').click(); await sleep(1100);
      const ad = (await logSince(t1)).find(r => r.kind === 'adj'); M(label + ' adj log', ad);
      atk(2, `${label}: the no-lot adjustment saves with a reason and an attributed log line (before → after)`, !!ad && ad.by === 'منى علي' && ad.ap === 'هاني' && !!ad.why && /من «/.test(ad.chg) && new RegExp('«' + qtyIn + '»').test(ad.chg), JSON.stringify(ad));
      const bal = await ev('const m=document.querySelector(".nova-ic-dialog .nx-sum"); return m?m.innerText.replace(/\\s+/g," "):""'); atk(2, `${label}: the balance now reads ${qtyIn}`, new RegExp('الرصيد:\\s*' + qtyIn).test(bal), bal);
    } else { atk(2, `${label}: a no-lot adjustment form opens (not a dead end)`, false, 'no form'); await page.locator('[data-ic-act="cancel-adj"]').first().click().catch(() => {}); await sleep(400); }
    await closeWin();
  }
  // archive the created item again (kept archived)
  await typeQ('R64'); await openItem('صنف R64'); await page.locator('[data-ic-act="archive"]').click(); await sleep(500);
  await page.locator('#nxWhy [data-nx-pre]').first().click().catch(() => {}); await page.locator('#nxWhy button[type=submit]').click().catch(() => {}); await sleep(1400); await cancelA();
}

/* ---------- 4. delivery before approval: counts and statuses only ---------- */
if (run(4)) {
  await clean();
  const now = Math.floor(Date.now() / 1000);
  const board = { ok: true, now, kpis: { today: 3, preparing: 0, ready: 1, out: 1, delivered: 1, late: 0, failed: 0, custody: 47500, avgMin: 22 }, drivers: [{ id: 'd1', name: 'سيد الطيار', active: true, active_jobs: 1, doneToday: 1, avgMin: 20, custody: { outstanding: 47500, collected: 3200 } }], requests: [], jobs: [{ id: 'j1', status: 'out', customer: 'عميل تجريبي', invoiceNo: '1001', phone: '', address: 'شارع التحرير', driverId: 'd1', collect: 3200, onAccount: true, createdAt: now - 1800, readyAt: now - 1700, pickedAt: now - 900 }, { id: 'j2', status: 'delivered', customer: 'عميل ثاني', invoiceNo: '1002', phone: '', address: 'المعادي', driverId: 'd1', collect: 1200, collected: 1200, createdAt: now - 5000, readyAt: now - 4900, pickedAt: now - 4000, doneAt: now - 3000 }] };
  await page.route('**/api/v1/dlv/board*', r => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(board) }));
  await ev('sessionStorage.setItem("nova.dlv.token","t"); return 1');
  const readDlv = () => ev('const v=document.getElementById("novaDlvView"); if(!v) return {txt:"",unlock:false}; const vis=[...v.querySelectorAll("*")].filter(e=>e.children.length===0&&e.getClientRects().length&&e.getBoundingClientRect().width>0&&e.textContent.trim()); const ad=[...v.querySelectorAll("button")].filter(b=>b.getClientRects().length&&/إضافة طيار|طيار جديد|ضيف طيار/.test(b.textContent)); return {txt:vis.map(e=>e.textContent.trim()).join(" | "), unlock:!!document.getElementById("nxDlvUnlock")&&document.getElementById("nxDlvUnlock").getClientRects().length>0, addBtn:ad.length, kpiNums:[...v.querySelectorAll(".dlv-kpis *")].filter(e=>e.children.length===0&&e.getClientRects().length).map(e=>e.textContent.trim()).join(" ")}');
  await toSale(); await page.locator('#novaDlvTab').click(); await sleep(2400); await shotN('4-delivery-before');
  const d1 = await readDlv(); M('delivery before approval (never approved)', d1);
  const bodyTxt = d1.txt.replace(/الأعداد والحالات عامة\.[^|]*\|/, ''); const leak = /سيد|عميل|شارع|المعادي|47[,.]?5|475|32\.00|3200|12\.00|آجل|يتحصّل|معاه|عهدة|عهده/.test(bodyTxt);
  atk(3, 'delivery before any approval: counts + statuses only — no courier names, no amounts, no on-account, no custody, no add-courier', !leak && d1.addBtn === 0 && d1.unlock, d1.txt.slice(0, 400));
  atk(3, 'the general counts are still shown (today / ready / out / delivered)', /\d/.test(d1.kpiNums || ''), d1.kpiNums);
  // after a stock approval the delivery view must STILL be counts-only
  await goStock('هاني'); await page.locator('#novaDlvTab').click(); await sleep(2200); const d2 = await readDlv();
  atk(3, 'after a STOCK approval delivery is still counts-only (the stock approval does not open custody)', !/سيد|32\.00|3200|معاه|آجل|يتحصّل/.test(d2.txt) && d2.addBtn === 0 && d2.unlock, d2.txt.slice(0, 300));
  await toSale(); await page.locator('#novaDlvTab').click(); await sleep(1800);
  await page.locator('#nxDlvUnlock button').first().click(); await sleep(700); await approve('هاني'); await sleep(2400); await shotN('4-delivery-after');
  const d3 = await readDlv(); M('delivery after the delivery approval', d3.txt.slice(0, 300));
  atk(3, 'after the DELIVERY approval custody, courier names and add-courier appear', /سيد/.test(d3.txt) && (d3.addBtn > 0 || /طيار/.test(d3.txt)), d3.txt.slice(0, 200));
  await toSale(); await page.locator('#novaDlvTab').click(); await sleep(1800); const d4 = await readDlv();
  atk(3, 'leaving delivery and coming back: the delivery approval is still alive (R65 item 7 — 10 minutes across doors), so custody stays open; «قفل» locks it', /سيد/.test(d4.txt), d4.txt.slice(0, 200));
  await clean();
  await page.locator('[data-page="sale"]').first().click(); await sleep(600);
  await cancelA(); await ev('document.getElementById("novaDlvView")&&0; return 1');
}

/* ---------- 5. first owner account: form not drawn ---------- */
if (run(5)) {
  await clean();
  await toSale(); await clickDoor('settings'); await approve('هاني'); await sleep(1200);
  const fo = await ev('const f=document.getElementById("novaNewForm"); const vis=[...document.querySelectorAll("#novaPageView input,#novaPageView select")].filter(e=>e.getClientRects().length&&/novaNew|novaAcc|AdminName|AdminPw/i.test(e.id)).map(e=>e.id); const n=document.getElementById("nxFirstLock"); const btn=[...document.querySelectorAll("button")].filter(b=>b.getClientRects().length&&/إنشاء حساب/.test(b.textContent)).length; let thrown=""; try{ window.novaAuth.createAccount({name:"مالك تجريبي",password:"Abcd1234!",role:"owner"}); }catch(e){ thrown=String(e&&e.message||e) } return {form:!!f, inputs:vis, note:n?n.innerText:"", btn, thrown, has:window.novaAuth.hasAccounts()}');
  M('first owner (settings)', fo); await shotN('5-first-owner');
  atk(4, 'settings: the add-account form is NOT drawn (no name / password / role fields, no «إنشاء حساب» button)', !fo.form && fo.inputs.length === 0 && fo.btn === 0, JSON.stringify(fo));
  atk(4, 'a locked explanation is shown instead (activation needs real verification by owner decision)', /مقفول|بعد ما نعتمد|التحقق/.test(fo.note), fo.note);
  atk(4, 'the API itself refuses creating the first account from a name-approved session', /مقفول/.test(fo.thrown) && fo.has === false, fo.thrown);
  const qs = await ev('const w=document.getElementById("novaQsStep2Ok"); return {ok:!!w, pw:!!document.getElementById("novaQsAdminPw"), lock:!!document.getElementById("nxQsLock")}'); M('quick-start step 2 (if present)', qs);
  atk(4, 'the quick-start wizard has no owner name/password fields either', !qs.pw && !qs.ok, JSON.stringify(qs));
  await toSale();
}

/* ---------- 6. stock export without cost (stock approval) vs exports with cost (accounts only); cost hidden everywhere ---------- */
if (run(6)) {
  await clean();
  await home();
  await page.locator('#nxMgBtn').click(); await sleep(400);
  const hasExp = await page.locator('#nxMgExp').count(); atk(5, 'the stock menu offers «تصدير المخزون (بدون تكلفة)»', hasExp === 1);
  let csv = '';
  if (hasExp) {
    const t0 = new Date(Date.now() - 1000).toISOString();
    const [dl] = await Promise.all([page.waitForEvent('download', { timeout: 9000 }).catch(() => null), (async () => { await page.locator('#nxMgExp').click(); await sleep(700); const go = page.locator('#nxxgo'); if (await go.count()) await go.click(); })()]); await sleep(900);
    if (dl) { const p = await dl.path(); csv = readFileSync(p, 'utf8'); M('download', dl.suggestedFilename()); }
    M('stock export header', csv.split('\n')[0]);
    atk(5, 'the stock export file has no cost column and no cost values', !!csv && !/تكلفة|cost/i.test(csv.split('\n')[0]) && csv.split('\n')[0].split(",").length <= 9, csv.split('\n')[0]);
    const ex = (await logSince(t0)).find(r => r.kind === 'expt'); M('export log', ex);
    atk(5, 'the export is logged with cashier + stock approver', !!ex && ex.by === 'منى علي' && ex.ap === 'هاني', JSON.stringify(ex));
  }
  await page.keyboard.press('Escape'); await sleep(300);
  // the export-with-cost panel needs the ACCOUNTS approval; the stock approval is not enough
  await clickDoor('reports'); const ask = await dlgUpA(); atk(5, 'the exports-with-cost panel is behind accounts approval (stock approval does not open accounts)', ask && (await page$()) !== 'reports', await scopeKeys()); 
  await approve('هاني'); await sleep(1200);
  await ev('const b=[...document.querySelectorAll("#novaPageView button")].find(x=>x.textContent.trim()==="المبيعات"); if(b) b.click(); return 1'); await sleep(1300);
  const eb = await page.locator('[data-export="stock"]').first(); const lbl = await eb.innerText().catch(() => '');
  atk(5, 'on the accounts page the stock export says it carries the cost', /بالتكلفة/.test(lbl), lbl);
  const [dl2] = await Promise.all([page.waitForEvent('download', { timeout: 9000 }).catch(() => null), eb.click()]); await sleep(800);
  const csv2 = dl2 ? readFileSync(await dl2.path(), 'utf8') : ''; M('accounts export header', csv2.split('\n')[0]);
  atk(5, 'the accounts export includes the cost column', /تكلفة/.test(csv2.split('\n')[0]), csv2.split('\n')[0]);
  await clean(); await toSale(); await goStock('هاني');
  // cost hidden everywhere under the stock approval only (the accounts approval from above is dropped by «قفل»)
  await home();
  const scan = async nm => { const t = await ev('const v=document.getElementById("novaPageView")||document.body; const d=document.querySelector(".nova-ic-dialog"); const els=[v,d,document.getElementById("novaStockCount")].filter(Boolean); return els.map(e=>e.innerText).join("\\n")'); return t; };
  const stockTxt = await scan(); atk(5, 'stock page text: no cost / stock-value words with numbers', !/(تكلفة|التكلفة|قيمة المخزون|cost)\s*[:：]?\s*[\d٠-٩]/.test(stockTxt), (stockTxt.match(/.{0,30}(تكلفة|التكلفة|قيمة المخزون).{0,30}/) || [''])[0]);
  await typeQ('بانادول'); const srchTxt = await scan(); atk(5, 'search results: no cost shown', !/(تكلفة|التكلفة)\s*[:：]?\s*[\d٠-٩]/.test(srchTxt));
  await openItem('بانادول 500 مجم'); const itemTxt = await scan(); M('item window cost cells', await ev('const t=document.querySelector(".nova-ic-dialog .nova-ic-sec table"); const ci=[...t.querySelectorAll("th")].findIndex(h=>/التكلفة/.test(h.innerText)); return [...t.querySelectorAll("tbody tr")].map(r=>r.children[ci].innerText.trim())'));
  atk(5, 'item window: cost cells hidden under the stock approval', (await ev('const t=document.querySelector(".nova-ic-dialog .nova-ic-sec table"); const ci=[...t.querySelectorAll("th")].findIndex(h=>/التكلفة/.test(h.innerText)); return [...t.querySelectorAll("tbody tr")].every(r=>!/\\d/.test(r.children[ci].innerText))')));
  // print: no cost without the accounts approval, and it does not hang
  await ev('window.__prints=0; window.print=function(){window.__prints++}; return 1');
  const tp0 = Date.now(); await page.locator('[data-ic-act="print"]').click(); await sleep(400); const tp = Date.now() - tp0;
  const ph = await ev('const h=document.getElementById("nova-ic-print-host"); return {prints:window.__prints, txt:h?h.textContent.replace(/\\s+/g," "):"", cls:document.body.classList.contains("nova-ic-printing")}');
  M('print', { ms: tp, prints: ph.prints, cls: ph.cls, txt: ph.txt.slice(0, 240) });
  atk(5, 'print opens at once (one print call, no hang) and the printed card shows the cost as hidden, no number', ph.prints === 1 && tp < 2000 && /مخفية/.test(ph.txt) && !/التكلفة\s*\d/.test(ph.txt), JSON.stringify({ ms: tp, p: ph.prints, t: ph.txt.slice(0, 220) }));
  await ev('document.body.classList.remove("nova-ic-printing"); return 1'); await closeWin();
  // count page cost
  await page.locator('#nxMgBtn').click(); await sleep(400); await page.locator('[data-inv-tool="novaStockCount"]').click(); await sleep(900);
  atk(5, 'the stocktake (tools door) asks its own approval', await dlgUpA(), await scopeKeys());
  if (await dlgUpA()) { await approve('هاني'); await sleep(1300); const cp = await ev('const s=document.getElementById("novaStockCount"); return s?s.innerText.replace(/\\s+/g," "):""'); atk(5, 'count differences show no money value under tools approval', /فرق التكلفة/.test(cp) && !/فرق التكلفة\s*[+-]?\d/.test(cp), cp.slice(0, 160)); await ev('const o=document.getElementById("novaStockCountOverlay"); if(o) o.remove(); return 1'); }
  await toSale();
}

/* ---------- 7. recall asks a written reason; undo stays linked ---------- */
if (run(7)) {
  await clean();
  await toSale(); await goStock('هاني'); await typeQ('قرب الانتهاء'); await openItem('قرب الانتهاء');
  const r0 = await ev('const k=window.novaStock.keyOf(window.NOVA_DEMO.products.find(p=>/قرب الانتهاء/.test(p.name))); const lot=window.novaStock.lots(k)[0].lot; const r=window.novaStock.recallLot(k,lot,"x"); return {r:r&&{ok:r.ok,error:r.error}, recalled:!!(window.novaStock.lots(k)[0].recalled)}');
  M('direct recallLot with no reason', r0);
  atk(6, 'a direct stock-layer recall without the approval/reason is refused', r0.r && r0.r.ok === false && !r0.recalled, JSON.stringify(r0));
  await page.locator('[data-ic-recall]').first().click(); await sleep(500); await page.locator('[data-nx-cok]').click(); await sleep(600);
  atk(7 - 1, 'recall via the screen: after the confirm it asks a written reason', await ev('return !!document.getElementById("nxWhy")'));
  await page.locator('#nxWhyIn').fill('a'); await page.locator('#nxWhy button[type=submit]').click(); await sleep(300);
  atk(6, 'recall: a one-letter reason is refused (lot not recalled)', (await ev('return document.querySelector("#nxWhy [data-nx-err]").innerText')).length > 3);
  const t0 = new Date(Date.now() - 1000).toISOString(); await whySubmit('تشغيلة مسحوبة من الشركة');
  const rc = (await logSince(t0)).find(r => r.kind === 'recall'); M('recall log', rc);
  atk(6, 'recall log line: cashier + approver + reason + before → after', !!rc && rc.by === 'منى علي' && rc.ap === 'هاني' && rc.why === 'تشغيلة مسحوبة من الشركة' && !!rc.chg, JSON.stringify(rc));
  await page.locator('[data-ic-unrecall]').first().click(); await sleep(500); await page.locator('#nxWhy [data-nx-pre]').first().click().catch(() => {}); await page.locator('#nxWhy button[type=submit]').click(); await sleep(1100);
  atk(6, 'cancelling the recall is logged', !!(await logSince(t0)).find(r => r.kind === 'unrecall'));
  await closeWin();
  // undo of an adjustment: stays linked to its original line, no new reason, appears as an attributed undo line
  await home(); await openItem('بانادول 500 مجم'); await saveAdj(1); await sleep(600);
  const ad = await lastLog('adj'); await page.locator('.nova-ic-dialog .nx-undo2:not([disabled])').first().click().catch(() => {}); await sleep(1300);
  const ud = await lastLog('adjundo'); M('undo line', ud);
  atk(6, 'the undo line names the original adjustment, is attributed (cashier + approver) and asked no new reason', !!ud && ud.by === 'منى علي' && ud.ap === 'هاني' && /تراجع عن تسوية/.test(ud.chg) && !(await ev('return !!document.getElementById("nxWhy")')), JSON.stringify(ud));
  const tl = await timelineText(); atk(6, 'the movement timeline shows the undo as its own attributed line', /تراجع|عكس/.test(tl) && /معتمد: هاني/.test(tl), tl.slice(0, 260));
  await closeWin();
}

/* ---------- 8. «العملاء والمديونيات» is alive behind its own approval ---------- */
if (run(8)) {
  await clean();
  await toSale(); await clickDoor('reports'); await approve('هاني'); await sleep(1200);
  const before = await ev('return {pg:document.body.dataset.activePage, txt:document.getElementById("novaPageView").innerText.replace(/\\s+/g," ").slice(0,80)}');
  await page.locator('button.nx-rep-link', { hasText: 'العملاء' }).first().click(); await sleep(900);
  const a = await dlgUpA(); const txt = await askedFor(); M('customers tab click', { asked: a, txt, page: await page$(), scopes: await scopeKeys() });
  atk(7, 'the customers tab asks its OWN approval (the accounts approval is not enough)', a && /العملاء/.test(txt), txt);
  await approve('هاني'); await sleep(1400); await shotN('8-customers');
  const after = await ev('return {pg:document.body.dataset.activePage, txt:document.getElementById("novaPageView")?document.getElementById("novaPageView").innerText.replace(/\\s+/g," ").slice(0,200):""}'); M('customers page', after);
  atk(7, 'after the customers approval the customers page opens (the tab is not dead)', after.pg === 'customers' && (await scopeKeys()).split(',').includes('customers'), JSON.stringify(after) + await scopeKeys());
  await toSale();
}

/* ---------- 9. search by the full name; print ---------- */
if (run(9)) {
  await clean();
  await home();
  await ev('const C=window.novaCatalogApi; if(!C.hasCode("9900064")) C.addItem({name:"[اختبار] أوجمنتين R64",barcode:"9900064",price:80,pack:"1 جم 14 قرص"}); return 1');
  await sleep(500);
  for (const [q, want] of [['بانادول', 'بانادول'], ['[اختبار] بانادول 500 مجم 20 قرص', 'بانادول 500 مجم'], ['بانادول 500 مجم 20 قرص', 'بانادول 500 مجم'], ['بانادول اكسترا 24 قرص', 'اكسترا'], ['أوجمنتين 1 جم 14 قرص', 'أوجمنتين R64']]) {
    await typeQ(q); const n = await ev('return [...document.querySelectorAll("#novaRows tr")].filter(r=>r.getClientRects().length&&!r.querySelector(".nova-empty")).map(r=>r.innerText.replace(/\\s+/g," ").slice(0,60))');
    const empty = await ev('return /مفيش صنف/.test(document.getElementById("novaPageView").innerText)');
    atk(8, `stock search «${q}» finds the item (not «مفيش صنف»)`, !empty && n.some(t => t.includes(want)), JSON.stringify(n.slice(0, 2)) + ' empty=' + empty);
  }
  await typeQ('');
}
console.log('console errors:', JSON.stringify(errors.slice(0, 3)));
const bad = A.flat().filter(x => !x).length; console.log(bad ? `FAIL ${bad}` : 'ALL PASS ' + A.flat().length); await browser.close(); process.exit(bad ? 1 : 0);
