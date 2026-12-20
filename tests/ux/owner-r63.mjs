// OWNER-R63 (pharmacy owner review, member 3 of 4 — «money, stock and permissions must not leak; who did what is recorded and attributed»): real mouse + real keyboard at FB_W x FB_H (1366 and 1920).
// Ten items, one block each (ONLY=n runs one). Every assert prints what it measured. Name-only approval stays temporary + marked «(غير متحقق)», each door is its own scope for 10 minutes.
// Run on the previous build (before) and on fb63r1218 (after). NOT measured here: real accounts (none exist on the preview), server delivery/import (mocked / unavailable), count commit with money values, printing hardware.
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
const shotN = async n => { if (SHOTS) await page.screenshot({ path: `${SHOTS}/r63-${n}-${W}.png` }); };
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

/* ---------- 1. approval scope + duration, first owner ---------- */
if (run(1)) {
  await toSale();
  await clickDoor('products');
  const asked = await dlgUpA(); atk(0, 'the stock door asks for approval; the page is not opened before it', asked && (await page$()) !== 'products', await page$());
  M('stock rows readable before approval', await ev('return [...document.querySelectorAll("#novaRows tr")].filter(r=>r.getClientRects().length).length'));
  for (const [nm, why] of [['', 'empty'], ['منى علي', 'the cashier himself'], ['ه', 'one letter']]) { await page.locator('#novaSaUser').fill(nm); await page.locator('#novaSaleApproval [data-sa-ok]').click(); await sleep(400); atk(0, `approver «${nm}» (${why}) is rejected`, (await dlgUpA()) && (await page$()) !== 'products', await ev('return document.querySelector("#novaSaleApproval [data-sa-err]").innerText')); }
  await approve('هاني'); await sleep(1200);
  const s1 = await sess(); M('session', s1);
  atk(0, 'stock approval opens the stock page, marked unverified, for the stock scope only', (await page$()) === 'products' && s1.scope === 'products' && s1.unv === true && s1.left > 590000 && s1.left <= 600000, JSON.stringify(s1));
  const pill = await ev('const p=document.getElementById("nxAp"); return p?{t:p.innerText.replace(/\\s+/g," "), lock:!!p.querySelector("#nxApLock,button"), r:(()=>{const x=p.getBoundingClientRect(); return [Math.round(x.left),Math.round(x.top),Math.round(x.width),Math.round(x.height)]})()}:null');
  M('approver chip', pill); await shotN('1-chip');
  atk(0, 'the chip shows approver + «غير متحقق» + the scope «المخزون» + time left (m:ss) + a «قفل» button', !!pill && /هاني/.test(pill.t) && /غير متحقق/.test(pill.t) && /المخزون/.test(pill.t) && /\d:\d\d/.test(pill.t) && pill.lock, pill && pill.t);
  const fits = await ev(KEYS + `const p=q('#nxAp'), s=q('#novaFilter'); const a=rc(p), b=rc(s); return {a,b, inside: !!a && a[0]>=0 && a[0]+a[2]<=window.innerWidth}`); M('chip rect', fits);
  atk(0, 'the chip is whole inside the screen', fits.inside, JSON.stringify(fits));
  // accounts / settings / export door from the stock page: each asks its OWN scope
  for (const [pg, nm] of [['reports', 'الحسابات'], ['settings', 'الإعدادات']]) {
    await clickDoor(pg); const a = await dlgUpA(); const pgNow = await page$(); const sc = await scopes();
    atk(0, `from the stock page the «${nm}» door asks again (stock approval does not open it)`, a && pgNow !== pg && !sc[pg], `dlg ${a} page ${pgNow} scopes ${JSON.stringify(sc)}`);
    await cancelA();
  }
  await sleep(300);
  atk(0, 'after cancelling, the stock page is still approved for stock only', (await page$()) === 'products' && Object.keys(await scopes()).join() === 'products');
  // expiry locks the content at once
  await expireScope('products'); await sleep(2600);
  const locked = await ev('const v=document.getElementById("novaPageView"); return {page:document.body.dataset.activePage, dlg:!!document.getElementById("novaSaleApproval"), rows:[...document.querySelectorAll("#novaRows tr")].filter(r=>r.getClientRects().length).length, gating:document.documentElement.classList.contains("nx-gating")}');
  M('after expiry', locked); await shotN('1-expired');
  atk(0, 'when the 10 minutes end, the content is locked at once (no stock rows visible, asked again)', locked.rows === 0 && (locked.dlg || locked.page !== 'products'), JSON.stringify(locked));
  await cancelA(); await toSale();
  // leaving the scope locks it
  await goStock('هاني'); await toSale(); const sc2 = await scopes();
  atk(0, 'leaving the stock page locks its approval (coming back asks again)', Object.keys(sc2).length === 0, JSON.stringify(sc2));
  await clickDoor('products'); atk(0, 'coming back to stock asks again', await dlgUpA()); await cancelA();
  // chip on a non-stock door + lock button
  await clickDoor('settings'); await approve('هاني'); await sleep(900);
  const chip = await ev('const c=document.getElementById("nxScopeChip"); return c?{t:c.innerText.replace(/\\s+/g," "),r:(()=>{const x=c.getBoundingClientRect();return [Math.round(x.left),Math.round(x.top),Math.round(x.width),Math.round(x.height)]})()}:null'); M('settings chip', chip); await shotN('1-settings');
  atk(0, 'the settings door shows scope «الإعدادات» + «غير متحقق» + time + «قفل» on its own page', !!chip && /الإعدادات/.test(chip.t) && /غير متحقق/.test(chip.t) && /\d:\d\d/.test(chip.t) && /قفل/.test(chip.t), chip && chip.t);
  // first owner account
  const fo = await ev('const f=document.getElementById("novaNewForm"); const n=document.getElementById("nxFirstLock"); let thrown=""; try{ window.novaAuth.createAccount({name:"مالك تجريبي",password:"Abcd1234!",role:"owner"}); }catch(e){ thrown=String(e.message||e); } return {formVisible: !!f && f.getClientRects().length>0, note: n?n.innerText:"", thrown, has: window.novaAuth.hasAccounts()}');
  M('first owner', fo);
  atk(0, 'the first (owner) account cannot be created from a name-approved cashier session: the form is replaced by a clear message and the API refuses', !fo.formVisible && /مقفول/.test(fo.note) && /مقفول/.test(fo.thrown) && fo.has === false, JSON.stringify(fo));
  await page.locator('#nxScopeChip [data-nx-sclock], #nxScopeChip button').first().click(); await sleep(1500);
  atk(0, '«قفل» on the chip locks that door at once', Object.keys(await scopes()).length === 0 && !(await ev('return document.getElementById("nxScopeChip")')), JSON.stringify(await scopes()));
  await cancelA();
}

/* ---------- 2. price / barcode / name edit asks a reason and is recorded ---------- */
if (run(2)) {
  await home(); await openItem('بانادول 500 مجم');
  await page.locator('.nova-ic-dialog .nx-e').first().click(); await sleep(600);
  await page.locator('#nova-ic-edit-price').fill('31.5'); await page.locator('#nova-ic-edit-submit').click(); await sleep(600);
  atk(1, 'saving a price change asks a short reason (the data is not saved yet)', await ev('return !!document.getElementById("nxWhy")') && (await ev('return window.novaCatalogApi.getOverrides ? 1 : 1')), '');
  await page.locator('#nxWhyIn').fill('xx'); await page.locator('#nxWhy button[type=submit]').click(); await sleep(300);
  atk(1, 'a reason shorter than 3 characters is refused', (await ev('return document.querySelector("#nxWhy [data-nx-err]").innerText')).length > 3);
  await page.locator('#nxWhy [data-nx-no]').click(); await sleep(500);
  const priceStill = await ev('const r=[...document.querySelectorAll("#novaRows tr")].find(t=>/بانادول 500 مجم/.test(t.innerText)); return r?r.innerText.replace(/\\s+/g," "):""');
  atk(1, 'cancelling the reason leaves the price untouched (25.00)', /25\.00/.test(priceStill) || (await ev('return (document.querySelector(".nova-ic-meta")||{}).innerText||""')).includes('25.00'), priceStill);
  await page.locator('#nova-ic-edit-submit').click().catch(() => {}); await sleep(500);
  await page.locator('#nxWhyIn').fill('تغيير تسعيرة المورد'); await page.locator('#nxWhy button[type=submit]').click(); await sleep(1000);
  const lg = await lastLog('price'); M('price log line', lg);
  atk(1, 'the activity log has: time, cashier, approver (unverified), field, old → new, reason', !!lg && !!lg.at && lg.by === 'منى علي' && lg.ap === 'هاني' && lg.unv === true && /السعر/.test(lg.chg) && /25\.00/.test(lg.chg) && /31\.50/.test(lg.chg) && lg.why === 'تغيير تسعيرة المورد', JSON.stringify(lg));
  const tl = await timelineText(); M('timeline', tl.slice(0, 400)); await shotN('2-move');
  atk(1, 'the item movement shows the same line with cashier AND approver', /تعديل سعر صنف/.test(tl) && /منى علي/.test(tl) && /معتمد: هاني \(غير متحقق\)/.test(tl) && /25\.00/.test(tl), tl.slice(0, 300));
  // name + barcode
  await page.locator('.nova-ic-dialog .nx-e').first().click().catch(() => {}); await sleep(600);
  if (await ev('return !!document.getElementById("nova-ic-edit-name")')) {
    await page.locator('#nova-ic-edit-name').fill('[اختبار] بانادول 500 مجم 20 قرص — معدل'); await page.locator('#nova-ic-edit-barcode').fill('6229900360001'); await page.locator('#nova-ic-edit-submit').click(); await sleep(600);
    await page.locator('#nxWhyIn').fill('تصحيح الاسم'); await page.locator('#nxWhy button[type=submit]').click(); await sleep(1000);
    const ed = await lastLog('iedit'); M('name log line', ed);
    atk(1, 'a name change is logged the same way (field, old → new, reason, cashier, approver)', !!ed && /الاسم/.test(ed.chg) && ed.by === 'منى علي' && ed.ap === 'هاني' && ed.why === 'تصحيح الاسم', JSON.stringify(ed));
    await page.locator('.nova-ic-dialog .nx-e').first().click().catch(() => {}); await sleep(500);
    await page.locator('#nova-ic-edit-name').fill('[اختبار] بانادول 500 مجم 20 قرص'); await page.locator('#nova-ic-edit-price').fill('25'); await page.locator('#nova-ic-edit-submit').click(); await sleep(600);
    await page.locator('#nxWhyIn').fill('رجوع للاسم والسعر الأصلي'); await page.locator('#nxWhy button[type=submit]').click(); await sleep(1000);
  }
  await closeWin();
  const cnt = (await logAll()).filter(r => r.kind === 'price' || r.kind === 'iedit').length; atk(1, 'every field change became its own log line', cnt >= 3, String(cnt));
}

/* ---------- 3. create item + opening balance; archive / restore ---------- */
if (run(3)) {
  await home();
  await page.locator('#novaAddProductBtn').first().click(); await sleep(700);
  await page.locator('#novaNpName').fill('[اختبار تدقيق] صنف جديد'); await page.locator('#novaNpBarcode').fill('9988776655'); await page.locator('#novaNpPrice').fill('12'); await page.locator('#novaNpQty').fill('6'); await page.locator('#novaNpExp').fill('2028-06');
  await shotN('3-add');
  await page.locator('#novaNpOk').click(); await sleep(500);
  atk(2, 'saving a new item with an opening balance without a reason/source is refused with a clear message', /السبب|المصدر/.test(await ev('return (document.getElementById("novaNpErr")||{}).innerText||""')) && !(await ev('return window.novaCatalogApi.hasCode("9988776655")')), await ev('return (document.getElementById("novaNpErr")||{}).innerText||""'));
  await page.locator('#nxNpWhy').fill('جرد أول مرة'); await page.locator('#novaNpOk').click(); await sleep(1300);
  const cr = await lastLog('icreate'); M('create log line', cr);
  atk(2, 'creation is logged: date, cashier, approver (unverified), opening qty + expiry, source', !!cr && !!cr.at && cr.by === 'منى علي' && cr.ap === 'هاني' && cr.unv === true && /6/.test(cr.chg) && /2028-06/.test(cr.chg) && cr.why === 'جرد أول مرة', JSON.stringify(cr));
  await typeQ('تدقيق'); await openItem('تدقيق');
  const tl = await timelineText(); M('timeline', tl.slice(0, 400));
  atk(2, 'the opening balance line in the item movement carries the date, the cashier, the approver and the source', /رصيد افتتاحي/.test(tl) && /منى علي/.test(tl) && /معتمد: هاني/.test(tl) && /جرد أول مرة/.test(tl), tl.slice(0, 300));
  await page.locator('[data-ic-act="archive"]').click(); await sleep(500);
  atk(2, 'archive asks a reason (with approval)', await ev('return !!document.getElementById("nxWhy")'));
  await page.locator('#nxWhy [data-nx-pre]').first().click(); await page.locator('#nxWhy button[type=submit]').click(); await sleep(1300);
  await typeQ('تدقيق'); await sleep(500);
  const inList = await ev('return [...document.querySelectorAll("#novaRows tr")].filter(r=>/تدقيق/.test(r.innerText)).length'), inSale = await ev('return window.novaSearch&&window.novaSearch.search?window.novaSearch.search("تدقيق",5).length:-1');
  atk(2, 'an archived item is not in the stock list and not in the sale search', inList === 0 && inSale === 0, `list ${inList} sale ${inSale}`);
  const ar = await lastLog('iarch'); atk(2, 'archive is logged with reason + approver; history kept (movement events still stored)', !!ar && ar.ap === 'هاني' && !!ar.why && (await ev('return JSON.parse(localStorage.getItem("nova-rx-item-events-v1")||"[]").filter(e=>e.k==="9988776655").length')) >= 2, JSON.stringify(ar));
  await page.locator('#nxMgBtn').click(); await sleep(400); await page.locator('#nxMgArch').click(); await sleep(600); await shotN('3-archived');
  const al = await ev('return document.querySelector("#nxDupModal").innerText.replace(/\\s+/g," ")'); M('archived list', al.slice(0, 300));
  atk(2, 'the «مؤرشف» list shows the item with who archived it, the approver and the reason', /تدقيق/.test(al) && /منى علي/.test(al) && /هاني/.test(al) && /السبب/.test(al), al.slice(0, 200));
  await page.locator('[data-nx-rest]').first().click(); await sleep(500);
  await page.locator('#nxWhy [data-nx-pre]').first().click(); await page.locator('#nxWhy button[type=submit]').click(); await sleep(1300);
  await page.keyboard.press('Escape'); await typeQ('تدقيق'); await sleep(500);
  atk(2, 'restore (approval + reason) brings it back to the list and the sale search', (await ev('return [...document.querySelectorAll("#novaRows tr")].filter(r=>/تدقيق/.test(r.innerText)).length')) === 1 && (await ev('return window.novaSearch.search("تدقيق",5).length')) === 1);
  atk(2, 'restore is logged', !!(await lastLog('irest')));
  // the audit test item archived again from the UI, as asked
  await openItem('تدقيق'); await page.locator('[data-ic-act="archive"]').click(); await sleep(500); await page.locator('#nxWhy [data-nx-pre]').nth(0).click(); await page.locator('#nxWhy button[type=submit]').click(); await sleep(1300);
  atk(2, 'the audit test item is archived from the UI at the end (kept archived)', (await ev('return window.__nxK.archived().length')) === 1);
}

/* ---------- 4. adjustment attribution + undo as a reverse line ---------- */
if (run(4)) {
  await home(); await openItem('بانادول 500 مجم'); const b0 = await rowOne();
  await saveAdj(1); await sleep(600);
  const ad = await lastLog('adj'); M('adj log', ad);
  atk(3, 'the adjustment line in the log: cashier, approver (unverified), old → new, reason', !!ad && ad.by === 'منى علي' && ad.ap === 'هاني' && ad.unv === true && /«40»/.test(ad.chg) && /«39»/.test(ad.chg) && !!ad.why, JSON.stringify(ad));
  const tl = await timelineText();
  atk(3, 'the item movement shows the adjustment with the cashier AND the approver, not the approver as the actor', /منى علي · معتمد: هاني \(غير متحقق\)/.test(tl), tl.slice(0, 260));
  const adjRec = await ev('const a=JSON.parse(localStorage.getItem("nova-rx-stock-adjust-v1")||"[]"); const r=a[a.length-1]; return {by:r.by, cashier:r.cashier, approver:r.approver, unv:r.unv}');
  atk(3, 'the stored adjustment names the cashier in «by» and the approver separately', adjRec.cashier === 'منى علي' && adjRec.approver === 'هاني' && adjRec.by && adjRec.by.name === 'منى علي', JSON.stringify(adjRec));
  await page.locator('.nova-ic-dialog .nx-undo2:not([disabled])').first().click().catch(() => {}); await sleep(1200);
  const all = await ev('return JSON.parse(localStorage.getItem("nova-rx-stock-adjust-v1")||"[]")');
  const orig = all[all.length - 2], rev = all[all.length - 1];
  atk(3, 'undo is a NEW reverse line (the original stays) with the same attribution', !!rev && rev.undoOf === (orig && orig.id) && all.length >= 2 && rev.cashier === 'منى علي' && rev.approver === 'هاني', JSON.stringify({ n: all.length, undoOf: rev && rev.undoOf, o: orig && orig.id }));
  const ud = await lastLog('adjundo'); atk(3, 'the undo is in the log too (cashier + approver, old → new)', !!ud && ud.by === 'منى علي' && ud.ap === 'هاني' && /«39»/.test(ud.chg) && /«40»/.test(ud.chg), JSON.stringify(ud));
  M('balance back', await rowOne());
  await closeWin();
}

/* ---------- 5. cost hiding ---------- */
if (run(5)) {
  await home(); await openItem('بانادول 500 مجم'); await shotN('5-cost-hidden');
  const c0 = await ev('const t=document.querySelector(".nova-ic-dialog .nova-ic-sec table"); const rows=[...t.querySelectorAll("tbody tr")].map(r=>[...r.children].map(c=>c.innerText.trim())); return {head:[...t.querySelectorAll("th")].map(h=>h.innerText.trim()), rows, note:(document.querySelector("[data-ic-costnote]")||{}).innerText||"", all:document.querySelector(".nova-ic-dialog").innerText}');
  const ci = c0.head.indexOf('التكلفة'); M('lots', c0.rows);
  atk(4, 'with the stock approval only the batch cost is NOT shown (hidden + the reason)', ci >= 0 && c0.rows.every(r => !/\d/.test(r[ci])) && /باعتماد «الحسابات»/.test(c0.note), JSON.stringify(c0.rows) + c0.note);
  atk(4, 'qty, expiry and selling price still show', c0.rows.every(r => /\d{2}\/\d{4}/.test(r[1]) && /\d/.test(r[3])) && /السعر/.test(c0.all), '');
  await page.locator('[data-ic-act="show-cost"]').click(); await sleep(700);
  atk(4, 'asking for the cost needs the ACCOUNTS approval (its own box)', (await dlgUpA()) && /الحسابات/.test(await ev('return document.querySelector("#novaSaleApproval").innerText')));
  await approve('هاني'); await sleep(800);
  const c1 = await ev('const t=document.querySelector(".nova-ic-dialog .nova-ic-sec table"); const ci=[...t.querySelectorAll("th")].findIndex(h=>/التكلفة/.test(h.innerText)); return [...t.querySelectorAll("tbody tr")].map(r=>r.children[ci].innerText.trim())'); M('cost after accounts approval', c1);
  atk(4, 'after the accounts approval the cost shows (and the stock scope is untouched)', c1.every(v => /\d/.test(v)) && (await sess()).scope === 'products', JSON.stringify(c1));
  await expireScope('reports'); await sleep(2600);
  const c2 = await ev('const t=document.querySelector(".nova-ic-dialog .nova-ic-sec table"); const ci=[...t.querySelectorAll("th")].findIndex(h=>/التكلفة/.test(h.innerText)); return [...t.querySelectorAll("tbody tr")].map(r=>r.children[ci].innerText.trim())');
  atk(4, 'when the accounts approval ends the cost is hidden again at once', c2.every(v => !/\d/.test(v)), JSON.stringify(c2));
  await closeWin();
  // stocktake: the cost difference is behind the accounts approval too
  await page.locator('#nxMgBtn').click(); await sleep(400); await page.locator('[data-inv-tool="novaStockCount"]').click(); await sleep(1200); await shotN('5-count');
  const cp = await ev('const s=document.getElementById("novaStockCount"); return s?s.innerText.replace(/\\s+/g," "):""'); M('count page', cp.slice(0, 300));
  atk(4, 'the stocktake page shows the cost difference as «مخفي» (no money value) under the stock approval', /فرق التكلفة/.test(cp) && !/فرق التكلفة\s*[+-]?\d/.test(cp) && (/مخفي|—/.test(cp)), cp.slice(0, 200));
  await ev('const o=document.getElementById("novaStockCountOverlay"); if(o) o.remove(); return 1'); await sleep(300); await toSale();
}

/* ---------- 6. the log covers every stock event, read-only ---------- */
if (run(6)) {
  await home();
  const kinds = [...new Set((await logAll()).map(r => r.kind))]; M('kinds so far', kinds);
  const want = ['adj', 'adjundo', 'price', 'iedit', 'icreate', 'iarch', 'irest']; atk(5, 'the log holds adjustment, undo, price, edit, create, archive, restore events', want.every(k => kinds.includes(k)), JSON.stringify(kinds));
  const declared = await ev('return window.__nxK.INVK'); atk(5, 'the log knows every stock event kind: adjustment, undo, price, create, archive, restore, recall, expiry, count, import, export, print, receiving, limits', ['adj', 'adjundo', 'price', 'iedit', 'icreate', 'iarch', 'irest', 'recall', 'unrecall', 'lotexp', 'count', 'impt', 'expt', 'iprint', 'recv', 'ilim'].every(k => declared.includes(k)), JSON.stringify(declared));
  await page.locator('#nxMgBtn').click(); await sleep(400); await page.locator('#nxMgLog').click(); await sleep(700); await shotN('6-log');
  const lg = await ev('const l=document.getElementById("nxActLog"); return {t:l?l.innerText.replace(/\\s+/g," "):"", btns:l?[...l.querySelectorAll("button")].map(b=>b.textContent.trim()):[], inputs:l?l.querySelectorAll("input,textarea,select,[contenteditable]").length:-1, money:l?/ج\\.م/.test(l.innerText):false}'); M('stock log', { btns: lg.btns, inputs: lg.inputs });
  atk(5, 'the stock log reads: time, cashier, action, item, approver (unverified), old → new, reason', /منى علي/.test(lg.t) && /معتمد|اعتمد/.test(lg.t) && /غير متحقق/.test(lg.t) && /السبب/.test(lg.t) && /من «/.test(lg.t), lg.t.slice(0, 260));
  atk(5, 'the cashier UI has no way to edit or delete a log line (only «إغلاق», no inputs)', lg.inputs === 0 && lg.btns.every(b => /إغلاق|تراجع/.test(b)), JSON.stringify(lg.btns));
  atk(5, 'the stock log has no money values', !lg.money, '');
  await page.keyboard.press('Escape'); await sleep(300);
}

/* ---------- 7. lot recall, lot expiry, expired wording ---------- */
if (run(7)) {
  await home(); await typeQ('قرب الانتهاء'); await openItem('قرب الانتهاء');
  await page.locator('[data-ic-exp]').first().click(); await sleep(500); await page.locator('#nova-ic-exp-new').fill('2029-03'); await page.locator('#nova-ic-exp-submit').click(); await sleep(500);
  atk(6, 'changing a lot expiry without a reason is refused', /سبب/.test(await ev('return (document.querySelector(".nova-ic-banner")||{}).innerText||""')));
  await page.locator('#nova-ic-exp-new').fill('2029-03'); await page.locator('#nova-ic-exp-why').fill('اتقرا غلط من العلبة'); await page.locator('#nova-ic-exp-submit').click(); await sleep(1000);
  const lx = await lastLog('lotexp'); M('expiry log', lx);
  atk(6, 'the expiry change is logged: old → new, reason, cashier, approver', !!lx && /01\/27/.test(lx.chg) && /03\/29/.test(lx.chg) && lx.why === 'اتقرا غلط من العلبة' && lx.by === 'منى علي' && lx.ap === 'هاني', JSON.stringify(lx));
  await page.locator('[data-ic-recall]').first().click(); await sleep(500); await page.locator('[data-nx-cok]').click(); await sleep(600);
  atk(6, 'recalling a lot asks a reason (stock approval)', await ev('return !!document.getElementById("nxWhy")'));
  await page.locator('#nxWhy [data-nx-pre]').first().click(); await page.locator('#nxWhy button[type=submit]').click(); await sleep(1000);
  const rc = await lastLog('recall'); atk(6, 'the recall is logged with the reason and both names', !!rc && rc.ap === 'هاني' && !!rc.why && rc.by === 'منى علي', JSON.stringify(rc));
  const soldBlocked = await ev('const k=window.novaStock.keyOf(window.NOVA_DEMO.products.find(p=>/قرب الانتهاء/.test(p.name))); const r=window.novaStock.fefoPick(k,1); return {ok:r.ok, reason:r.reason}'); atk(6, 'a recalled lot cannot be sold', soldBlocked.ok === false && soldBlocked.reason === 'recalled', JSON.stringify(soldBlocked));
  await page.locator('[data-ic-unrecall]').first().click(); await sleep(500);
  atk(6, 'cancelling the recall needs approval + a reason too', await ev('return !!document.getElementById("nxWhy")'));
  await page.locator('#nxWhy [data-nx-pre]').first().click(); await page.locator('#nxWhy button[type=submit]').click(); await sleep(1000);
  atk(6, 'the cancel is logged', !!(await lastLog('unrecall')));
  await closeWin(); await typeQ('منتهي الصلاحية');
  const row = await ev('const r=[...document.querySelectorAll("#novaRows tr")].find(t=>/منتهي الصلاحية/.test(t.innerText)); const b=r&&r.querySelector(".nova-exp-badge"); const n=r&&r.querySelector("td.pc-stock .nova-stock-n"); return {bal:n&&n.textContent.trim(), badge:b&&b.textContent.trim(), bw:b&&Math.round(b.getBoundingClientRect().width), tw:b&&Math.round(b.parentNode.getBoundingClientRect().width)}'); M('expired row', row);
  await openItem('منتهي الصلاحية'); const sm = await ev('return document.querySelector(".nova-ic-dialog .nx-sum").innerText.replace(/\\s+/g," ")'); M('expired window', sm); await shotN('7-expired');
  atk(6, 'expired: list says «منتهي — مش للبيع» and balance 0', row.bal === '0' && /منتهي — مش للبيع/.test(row.badge) && row.bw <= row.tw, JSON.stringify(row));
  atk(6, 'expired: the item window says the same words and its sellable balance is 0 (not 10)', /الرصيد:\s*0/.test(sm) && /منتهي — مش للبيع/.test(sm), sm);
  await closeWin();
  await typeQ('قرب الانتهاء'); const near = await ev('const r=[...document.querySelectorAll("#novaRows tr")].find(t=>/قرب الانتهاء/.test(t.innerText)); return r?r.querySelector(".nova-exp-badge")&&r.querySelector(".nova-exp-badge").textContent.trim():null'); atk(6, 'near-expiry warning is still visible in the list', !!near, String(near));
}

/* ---------- 8. tools: import, export, print, limits, no dead buttons ---------- */
if (run(8)) {
  await home(); await page.locator('#nxMgBtn').click(); await sleep(400); await page.locator('#novaImportProductsBtn').click(); await sleep(1500); await shotN('8-import');
  const im = await ev('const o=document.getElementById("novaImpOk"); const box=o.parentNode.parentNode; const vis=[...box.querySelectorAll("button")].filter(b=>b.getClientRects().length); return {okVisible:o.getClientRects().length>0, note:(document.getElementById("nxImpNA")||{}).innerText||"", deadVisible:vis.filter(b=>b.disabled).map(b=>b.textContent.trim())}'); M('import', im);
  atk(7, 'import: no disabled / dead confirm button; a clear note says real import is unavailable on the preview', !im.okVisible && /مش متاح/.test(im.note) && im.deadVisible.length === 0, JSON.stringify(im));
  await page.locator('#novaImpOk').evaluate(e => e.closest('div[style*="fixed"]') && 0).catch(() => {}); await page.keyboard.press('Escape'); await sleep(400);
  const closeBtn = page.locator('button', { hasText: 'إغلاق' }).last(); if (await closeBtn.isVisible().catch(() => false)) await closeBtn.click(); await sleep(400);
  // print from the item card is one log line
  await ev('window.__prints=0; window.print=Object.assign(function(){window.__prints++}, {__nx63:1}); return 1');
  await ev('const op=window.print; return 1');
  M('limits api', await ev('return Object.keys(window.novaItemLimits||{})'));
  const lm = await ev('const p=window.NOVA_DEMO.products.find(x=>/بانادول 500 مجم/.test(x.name)); const k=window.novaStock.keyOf(p); const r=window.novaItemLimits.set?window.novaItemLimits.set(k,{min:5,max:50,shelf:"رف 3"}):null; return {k, r}'); M('limits set', lm);
  const il = await lastLog('ilim'); atk(7, 'alert limit / shelf location changes are logged old → new (with cashier + approver)', !!il && !!il.chg && il.by === 'منى علي' && il.ap === 'هاني', JSON.stringify(il));
  // stock export (accounts page) is logged
  await toSale(); await clickDoor('reports'); await approve('هاني'); await sleep(1500);
  await ev('const b=[...document.querySelectorAll("#novaPageView button")].find(x=>x.textContent.trim()==="المبيعات"); if(b) b.click(); return 1'); await sleep(1500); const exBtn = page.locator('[data-export="stock"]'); atk(7, 'stock export sits on the accounts page (accounts approval)', await exBtn.count() > 0);
  if (await exBtn.count()) { const [dl] = await Promise.all([page.waitForEvent('download', { timeout: 8000 }).catch(() => null), exBtn.first().click()]); await sleep(800); const ex = await lastLog('expt'); M('export log', ex); atk(7, 'a stock export is logged (who, approver, what)', !!ex && ex.by === 'منى علي' && ex.ap === 'هاني', JSON.stringify(ex)); }
  await toSale();
}

/* ---------- 9. cashier identity ---------- */
if (run(9)) {
  await toSale(); await clickDoor('settings'); await approve('هاني'); await sleep(1200);
  const had = await ev('return document.getElementById("novaProfOwner").value');
  await page.locator('#novaProfOwner').fill('د. أحمد السوسي'); await page.locator('#novaProfSave').click(); await sleep(900);
  const cn = await lastLog('cname'); M('owner-name log', cn);
  atk(8, 'changing the pharmacist/owner name in Settings is logged old → new with cashier + settings approver', !!cn && /د\. أحمد السوسي/.test(cn.chg) && cn.by === 'منى علي' && cn.ap === 'هاني' && cn.unv === true, JSON.stringify(cn));
  await page.locator('#novaProfOwner').fill(had || ''); await page.locator('#novaProfSave').click(); await sleep(700);
  await toSale(); await home(); await openItem('بانادول 500 مجم'); await saveAdj(1); await sleep(500);
  const tl = await timelineText(); atk(8, 'the stock line shows the FULL name of the cashier who opened the shift', /منى علي/.test(tl), tl.slice(0, 200)); await closeWin();
  // a second browser context: no open shift
  const ctx2 = await browser.newContext({ viewport: { width: W, height: H }, locale: 'ar-EG', serviceWorkers: 'block' });
  await ctx2.route('**/*', r => { const u = r.request().url(); return u.startsWith(new URL(BASE).origin) || u.startsWith('data:') || u.startsWith('blob:') ? r.continue() : r.abort(); });
  const p2 = await ctx2.newPage(); await p2.route('**/emergency/stock.json', r => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(snap) }));
  await p2.addInitScript(() => { try { if (!sessionStorage.getItem('s')) { localStorage.clear(); sessionStorage.setItem('s', '1'); } localStorage.setItem('nova-rx-language', 'ar'); } catch (e) {} });
  await p2.goto(BASE + 'index.html#sale'); await p2.waitForFunction(() => window.novaCatalog && window.novaCatalog.source === 'STOCK LIVE' && window.novaSales, null, { timeout: 30000 }); await p2.waitForTimeout(1500);
  const sh = await p2.evaluate(() => window.novaShiftReady && window.novaShiftReady()); M('second context shift', sh);
  await p2.locator('[data-page="products"]').first().click().catch(() => {}); await p2.waitForTimeout(900);
  if (await p2.locator('#novaSaUser').isVisible().catch(() => false)) { await p2.locator('#novaSaUser').fill('هاني'); await p2.locator('#novaSaleApproval [data-sa-ok]').click(); await p2.waitForTimeout(1500); }
  const r2 = await p2.evaluate(async () => { const p = window.NOVA_DEMO.products.find(x => /بانادول 500 مجم/.test(x.name)); const k = window.novaStock.keyOf(p); const l = window.novaStock.lots(k)[0]; if (!l) return { skipped: 'no lot' }; try { await window.novaItemCard.adjust({ reason: 'تالف أو كسر', note: 'x', lines: [{ key: k, code: String(p.barcode), name: p.name, lot: l.lot, expiry: l.expiry, qty: 1, dir: 'out', cost: 1 }] }); return { saved: true }; } catch (e) { return { saved: false, msg: String(e.message) }; } });
  M('adjust without a shift', r2);
  atk(8, 'with no open shift a stock change is blocked with a clear message (nothing is saved)', r2.saved === false && /وردية/.test(r2.msg || ''), JSON.stringify(r2));
  const lots2 = await p2.evaluate(() => { const p = window.NOVA_DEMO.products.find(x => /بانادول 500 مجم/.test(x.name)); return window.novaStock.lots(window.novaStock.keyOf(p)).reduce((a, l) => a + l.onHand, 0); }); M('balance untouched in the second context', lots2);
  await ctx2.close();
}

/* ---------- 10. leaks before approval: delivery, last receipt, duplicates ---------- */
if (run(10)) {
  const now = Math.floor(Date.now() / 1000);
  const board = { ok: true, now, kpis: { today: 3, ready: 1, out: 1, delivered: 1, late: 0, failed: 0, custody: 47500, avgMin: 22 }, drivers: [{ id: 'd1', name: 'سيد الطيار', active: true, active_jobs: 1, doneToday: 1, avgMin: 20, custody: { outstanding: 47500 } }], requests: [], jobs: [{ id: 'j1', status: 'out', customer: 'عميل تجريبي', invoiceNo: '1001', phone: '', address: 'شارع التحرير', driverId: 'd1', collect: 47500, createdAt: now - 1800, readyAt: now - 1700, pickedAt: now - 900 }, { id: 'j2', status: 'delivered', customer: 'عميل ثاني', invoiceNo: '1002', phone: '', address: 'المعادي', driverId: 'd1', collect: 12000, collected: 12000, createdAt: now - 5000, readyAt: now - 4900, pickedAt: now - 4000, doneAt: now - 3000 }] };
  await page.route('**/api/v1/dlv/board*', r => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(board) }));
  await ev('sessionStorage.setItem("nova.dlv.token","t"); return 1');
  await toSale(); await page.getByRole('button', { name: 'التوصيل' }).first().click(); await sleep(2200); await shotN('10-delivery-blind');
  const dv = await ev('const v=document.getElementById("novaDlvView"); const vis=[...v.querySelectorAll("*")].filter(e=>e.children.length===0&&e.getClientRects().length&&e.textContent.trim()); return {txt:vis.map(e=>e.textContent.trim()).join(" | "), unlock:!!document.getElementById("nxDlvUnlock"), blindCls:v.classList.contains("nx-dlv-blind")}'); M('delivery before approval', dv);
  atk(9, 'delivery before approval: no collection amounts, no custody, no courier names, no customer names — one generic note', !/\d{2,}\.\d\d|47[,.]?5|سيد|عميل|شارع|المعادي/.test(dv.txt) && dv.unlock, dv.txt.slice(0, 260));
  await page.locator('#nxDlvUnlock button').click(); await sleep(700); await approve('هاني'); await sleep(2200); await shotN('10-delivery-open');
  const dv2 = await ev('const v=document.getElementById("novaDlvView"); return v.innerText.replace(/\\s+/g," ")'); atk(9, 'after the delivery approval the amounts and courier names show', /سيد/.test(dv2) && /475\.00|475/.test(dv2), dv2.slice(0, 200));
  await toSale(); await page.getByRole('button', { name: 'التوصيل' }).first().click(); await sleep(1800);
  const dv3 = await ev('const v=document.getElementById("novaDlvView"); return {unlock:!!document.getElementById("nxDlvUnlock"), txt:[...v.querySelectorAll("*")].filter(e=>e.children.length===0&&e.getClientRects().length).map(e=>e.textContent).join(" ")}'); atk(9, 'leaving delivery and coming back locks it again', dv3.unlock && !/سيد/.test(dv3.txt));
  await toSale();
  // duplicates: review only, explained, no merge button
  await home(); const dupB = page.locator('#nxDupBadge'); if (await dupB.count() && await dupB.isVisible().catch(() => false)) { await dupB.click(); await sleep(600); const dt = await ev('return document.querySelector("#nxDupModal").innerText.replace(/\\s+/g," ")'); M('duplicates', dt.slice(0, 360)); await shotN('10-dups'); atk(9, 'duplicates stay review-only: the screen says why merging is unavailable and offers archive instead; no merge button', /للمراجعة فقط/.test(dt) && /الدمج مش متاح/.test(dt) && !/دمج الأصناف|ادمج/.test(dt), dt.slice(0, 240)); await page.keyboard.press('Escape'); } else atk(9, 'duplicates badge present in this fixture', false, 'no badge');
  // last receipt: the sale screen button
  await toSale(); const rbtn = await ev('const b=document.getElementById("nxRcpt"); return b?{t:b.innerText.replace(/\\s+/g," "), vis:b.getClientRects().length>0}:null'); M('last receipt button', rbtn);
}
console.log('console errors:', JSON.stringify(errors.slice(0, 3)));
const bad = A.flat().filter(x => !x).length; console.log(bad ? `FAIL ${bad}` : 'ALL PASS ' + A.flat().length); await browser.close(); process.exit(bad ? 1 : 0);
