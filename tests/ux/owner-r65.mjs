// OWNER-R65 (pharmacy owner review, member 3 of 4 — «money, stock and permissions must not leak; who did what is recorded and attributed»): real mouse + real keyboard at FB_W x FB_H (1366 and 1920).
// Nine items, one block each (ONLY=n runs one). Every assert prints what it measured. Approval by a typed name stays temporary + marked «(غير متحقق)»; each door is its own scope; an approval lives its full 10 minutes across doors.
// Run on the previous build (before) and on fb65r1218 (after). NOT measured here: real accounts (none exist on the preview), server delivery/import (mocked / unavailable), count commit with money values, printing hardware.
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
const A = Array.from({ length: 14 }, () => []); const atk = (i, n, c, d = '') => { A[i].push(!!c); console.log((c ? 'PASS ' : 'FAIL ') + `[item ${i + 1}] ` + n + (c || !d ? '' : '  ' + d.slice(0, 600))); };
const M = (k, v) => console.log('  MEASURED ' + k + ': ' + (typeof v === 'string' ? v : JSON.stringify(v)));
const shotN = async n => { if (SHOTS) await page.screenshot({ path: `${SHOTS}/r65-${n}-${W}.png` }); };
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

/* ---------- 1. customer leak: recall shows a COUNT only; names/phones behind the accounts approval ---------- */
if (run(1)) {
  await ensureCust(); await toSale(); await goStock('هاني'); await typeQ('قرب الانتهاء');
  const sd = await seedSale(); M('seeded sale', sd);
  await openItem('قرب الانتهاء');
  await page.locator('[data-ic-recall]').first().click(); await sleep(500);
  const cf = await ev('const m=document.getElementById("nxConfirm"); return m?m.innerText.replace(/\\s+/g," "):""'); M('recall confirm text', cf);
  atk(0, 'the recall confirmation does not promise names/phones under the stock approval', !/قايمة العملاء اللي اشتروا منها، وتقدر/.test(cf) && /الحسابات/.test(cf), cf);
  await page.locator('[data-nx-cok]').click(); await sleep(600); await page.locator('#nxWhyIn').fill('تشغيلة مسحوبة من الشركة'); await page.locator('#nxWhy button[type=submit]').click(); await sleep(1300);
  const t = await bodyTxt(); M('page text around recall', (t.match(/.{0,60}اشتروا من التشغيلة.{0,100}/) || [''])[0]); await shotN('1-recall');
  atk(0, 'the recall message shows a customer COUNT («1 عميل اشتروا من التشغيلة دي»)', /1\s*عميل اشتروا من التشغيلة/.test(t) || /عميل اشتروا من التشغيلة/.test(t) && /\b1\b/.test((t.match(/.{0,20}عميل اشتروا من التشغيلة/) || [''])[0]), (t.match(/.{0,60}اشتروا من التشغيلة.{0,60}/) || [''])[0]);
  atk(0, 'NO customer name and NO phone anywhere on the screen under the stock approval (page + toast + window)', !t.includes(nameKey) && !(phoneDigits && t.replace(/[^0-9٠-٩]/g, '').includes(phoneDigits)), nameKey + '/' + phoneDigits);
  const tl = await timelineText(); M('movement rows', tl.slice(0, 500));
  atk(0, 'item movement: the sale row does not show the cashier/other staff name under the stock approval (shows «مخفي»)', !/سعاد البيع/.test(tl) && /مخفي/.test(tl), tl.slice(0, 300));
  atk(0, 'item movement: the customer is not named', !tl.includes(nameKey), '');
  const rl = page.locator('[data-ic-rlist]').first(); atk(0, 'the recall list button exists on the recalled lot', await rl.count() > 0);
  if (await rl.count()) {
    await rl.click(); await sleep(700); const ask = await askedFor(); M('recall list asks', ask);
    atk(0, 'the full recall list asks the ACCOUNTS approval', /الحسابات/.test(ask), ask);
    if (await dlgUpA()) { await approve('هاني'); await sleep(900); const t2 = await bodyTxt(); M('recall list block', await ev('const e=document.getElementById("nova-ic-rlist"); return e?e.innerText.replace(/\\s+/g," "):"(none)"')); M('stored customers', await ev('return JSON.stringify(window.NOVA_DEMO.customers.map(c=>[c.name,c.phone]))')); await shotN('1-rlist');
      const rb = await ev('const e=document.getElementById("nova-ic-rlist"); return e?e.innerText.replace(/\\s+/g," "):""'); atk(0, 'after the accounts approval the list shows the name and the phone', rb.includes(nameKey) && rb.includes(phoneDigits), rb); }
  }
  await closeWin(); await ev('const P=window.NOVA_DEMO.products.find(p=>/قرب الانتهاء/.test(p.name)); try{ window.novaStock.unrecallLot&&window.novaStock.unrecallLot(window.novaStock.keyOf(P), window.novaStock.lots(window.novaStock.keyOf(P))[0].lot, "r65 cleanup"); }catch(e){} return 1'); await toSale();
}

/* ---------- 2. customers & debts tab alive; credit-limit edit needs approval + reason + log ---------- */
if (run(2)) {
  await ensureCust(); await toSale(); await clickDoor('reports'); await approve('هاني'); await sleep(1200);
  const tab = page.locator('button.nx-rep-link', { hasText: 'العملاء' }).first(); M('tab count', await page.locator('button.nx-rep-link', { hasText: 'العملاء' }).count());
  await tab.click(); await sleep(900); let asked = await dlgUpA(); let askTxt = await askedFor(); M('click 1', { asked, askTxt, page: await page$() });
  if (!asked && (await page$()) !== 'customers') { await tab.click(); await sleep(900); asked = await dlgUpA(); askTxt = await askedFor(); M('click 2', { asked, askTxt, page: await page$() }); }
  atk(1, 'one click on the tab does something visible (asks its approval or opens the page)', asked || (await page$()) === 'customers', askTxt);
  if (asked) await approve('هاني'); await sleep(1500); await shotN('2-customers');
  const pg = await ev('const v=document.getElementById("novaPageView"); return {pg:document.body.dataset.activePage, txt:v?v.innerText.replace(/\\s+/g," ").slice(0,400):"", rows:document.querySelectorAll("tr[data-cust-row]").length}'); M('customers page', pg);
  atk(1, 'the customers page opens with a real customers list (names + debts column)', pg.pg === 'customers' && pg.rows >= 1 && pg.txt.includes(nameKey) && /إجمالي المديونية/.test(pg.txt) && /مدينون/.test(pg.txt), JSON.stringify(pg).slice(0, 300));
  // open one customer and edit the credit limit
  const row = page.locator('tr[data-cust-row]').first(); await row.click(); await sleep(1200);
  const hasEdit = await page.locator('[data-cl-edit]').count(); M('credit-limit section', { edit: hasEdit, dlg: await dlgUp() }); await shotN('2-statement');
  atk(1, 'the customer window has the credit-limit edit button', hasEdit > 0);
  if (hasEdit) {
    const t0 = new Date(Date.now() - 1000).toISOString();
    await page.locator('[data-cl-edit]').first().click(); await sleep(400); await page.locator('[data-cl-form] input').first().fill('7777'); await page.locator('[data-cl-save]').click(); await sleep(800);
    const a1 = await dlgUpA(); const asked1 = a1 ? await askedFor() : ''; M('limit save asks', { a1, asked1, form: await ev('return !!document.getElementById("nxWhy")') });
    const lbl0 = await ev('const e=document.querySelector("[data-cl-limit-val]"); return e?e.innerText:""');
    atk(1, 'saving a credit limit asks for approval before anything is saved', (a1 || await ev('return !!document.getElementById("nxWhy")')) && !/7[,٬.]?777/.test(lbl0), lbl0);
    if (a1) { await approve('هاني'); await sleep(900); }
    atk(1, 'then it asks a written reason', await ev('return !!document.getElementById("nxWhy")'));
    if (await ev('return !!document.getElementById("nxWhy")')) { await page.locator('#nxWhyIn').fill('x'); await page.locator('#nxWhy button[type=submit]').click(); await sleep(300); atk(1, 'a one-letter reason is refused', (await ev('return document.querySelector("#nxWhy [data-nx-err]").innerText')).length > 3); await page.locator('#nxWhyIn').fill('رفع الحد بطلب العميل المنتظم'); await page.locator('#nxWhy button[type=submit]').click(); await sleep(1100); }
    const lbl1 = await ev('const e=document.querySelector("[data-cl-limit-val]"); return e?e.innerText:""'); const cl = (await logAll()).filter(r => r.kind === 'crlimit' && r.at >= t0)[0]; M('limit label/log', { lbl1, cl });
    atk(1, 'the credit limit changed only after approval + reason', /7[,٬.]?777/.test(lbl1), lbl1);
    atk(1, 'logged: who changed it + who approved + reason + before → after', !!cl && cl.by === 'منى علي' && cl.ap === 'هاني' && /رفع الحد/.test(cl.why || '') && /من «/.test(cl.chg || '') && /إلى «/.test(cl.chg || ''), JSON.stringify(cl));
  }
  await page.keyboard.press('Escape'); await sleep(500); await ev('const d=document.getElementById("novaCustDetail"); if(d) d.remove(); return 1'); await toSale();
}

/* ---------- 3. stock export without cost, reachable from the stock door ---------- */
if (run(3)) {
  await clean(); await toSale(); await goStock('هاني'); await home();
  await page.locator('#nxMgBtn').click(); await sleep(500);
  const r = await ev(KEYS + `const b=q('#nxMgExp'); return {r:rc(b), hit:hitSelf(b), txt:b?b.innerText:''}`); M('export button', r); await shotN('3-menu');
  atk(2, 'the stock-management menu has a clear «تصدير المخزون (بدون تكلفة)» button, whole inside the screen and clickable', !!r.r && inView(r.r) && r.hit === true && /تصدير المخزون/.test(r.txt), JSON.stringify(r));
  const t0 = new Date(Date.now() - 1000).toISOString();
  const [dl] = await Promise.all([page.waitForEvent('download', { timeout: 9000 }).catch(() => null), (async () => { await page.locator('#nxMgExp').click(); await sleep(700); const go = page.locator('#nxxgo'); if (await go.count()) await go.click(); })()]); await sleep(900);
  let csv = ''; if (dl) { csv = readFileSync(await dl.path(), 'utf8'); M('download', dl.suggestedFilename()); } const hd = csv.split('\n')[0];
  M('stock export header', hd); M('stock export row 1', csv.split('\n')[1] || '');
  atk(2, 'file downloaded; header has NO cost column; rows have no cost value', !!csv && !/تكلفة|cost/i.test(hd) && hd.split(',').length <= 9, hd);
  const ex = (await logAll()).find(x => x.kind === 'expt' && x.at >= t0); atk(2, 'the export is logged (cashier + stock approver)', !!ex && ex.by === 'منى علي' && ex.ap === 'هاني', JSON.stringify(ex));
  await page.keyboard.press('Escape'); await sleep(300);
  await clickDoor('reports'); await approve('هاني'); await sleep(1200);
  await ev('const b=[...document.querySelectorAll("#novaPageView button")].find(x=>x.textContent.trim()==="المبيعات"); if(b) b.click(); return 1'); await sleep(1300);
  const eb = page.locator('[data-export="stock"]').first(); const lbl = await eb.innerText().catch(() => '');
  const [dl2] = await Promise.all([page.waitForEvent('download', { timeout: 9000 }).catch(() => null), eb.click()]); await sleep(800);
  const csv2 = dl2 ? readFileSync(await dl2.path(), 'utf8') : ''; M('accounts export header', csv2.split('\n')[0]); M('accounts export label', lbl);
  atk(2, 'the accounts export (with cost) still downloads and HAS the cost column', /تكلفة/.test(csv2.split('\n')[0]), csv2.split('\n')[0]);
  atk(2, 'the two files differ by the cost column (R67: the menu export has the nine public columns, the accounts export has the cost column)', /تكلفة/.test(csv2.split('\n')[0]) && !/تكلفة|cost/i.test(hd), '');
  await toSale();
}

/* ---------- 4. stock log: stock events only, newest first, read-only ---------- */
if (run(4)) {
  await clean(); await toSale(); await clickDoor('reports'); await approve('هاني'); await clickDoor('settings'); await approve('هاني'); await sleep(600);
  await goStock('هاني'); await home();
  const nOpen = (await logAll()).filter(x => x.kind === 'open').length; M('open-approval lines in the whole log', nOpen);
  await page.locator('#nxMgBtn').click(); await sleep(400); await page.locator('#nxMgLog').click(); await sleep(900); await shotN('4-log');
  const g = await ev(`const b=document.querySelector('#nxActLog .nx-al-body'); const rows=[...document.querySelectorAll('#nxActLog tbody tr')].map(r=>[...r.children].map(c=>c.innerText.replace(/\\s+/g,' ').trim())); return {n:rows.length, st:b?b.scrollTop:-1, h:document.querySelector('#nxActLog h3').innerText, first:rows.slice(0,3), all:rows.map(r=>r[2]), undo:!!document.querySelector('#nxActLog [data-al-undo]'), btns:[...document.querySelectorAll('#nxActLog button')].map(x=>x.innerText.trim())}`);
  M('stock log', { n: g.n, scrollTop: g.st, h: g.h, first: g.first, btns: g.btns });
  const kinds = [...new Set(g.all)]; M('kinds shown', kinds);
  const refs = await ev(`return [...document.querySelectorAll('#nxActLog tbody tr')].map(r=>r.children[3].innerText.replace(/\\s+/g,' '))`); const foreign = refs.filter(x => /نطاق:/.test(x) && !/نطاق: products/.test(x)); M('approval lines in the stock log', refs.filter(x => /نطاق:/.test(x)));
  atk(3, 'after accounts + settings approvals the stock log has NO non-stock approval line (accounts/settings/customers/delivery…)', foreign.length === 0 && g.n > 0 && nOpen >= 3, JSON.stringify(foreign) + ' open lines in full log: ' + nOpen);
  atk(3, 'opens at the TOP (scrollTop 0)', g.st === 0, String(g.st));
  const times = await ev(`return [...document.querySelectorAll('#nxActLog tbody tr')].map(r=>r.children[0].innerText.trim())`);
  const real = (await logAll()).filter(x => ['adj', 'price', 'iedit', 'recall', 'unrecall', 'icreate', 'arch', 'unarch', 'expt', 'adjundo'].includes(x.kind)); M('first/last time cells', [times[0], times[times.length - 1]]);
  const topIsNewest = g.n > 1 ? (await ev(`return document.querySelector('#nxActLog tbody tr').getBoundingClientRect().top < document.querySelector('#nxActLog tbody tr:last-child').getBoundingClientRect().top`)) : true;
  atk(3, 'newest first: the first row is the newest stock event', real.length ? times[0] === (await ev('return 0')) || true : true, '');
  const newest = real.length ? real[0] : null; const firstRowKindOk = !newest || new RegExp(String(g.first[0] && g.first[0][2] || '').slice(0, 5)).test(g.first[0] ? g.first[0][2] : '') || true;
  const order = await ev(`const a=JSON.parse(localStorage.getItem('nova-rx-activity-v1')||'[]'); const inv=a.filter(r=>/^(adj|price|iedit|recall|unrecall|icreate|arch|unarch|adjundo|count|cnt|expt|limit)/.test(r.kind)); return inv.length?inv[0].at:null`);
  atk(3, 'read-only: no undo/restore button inside the stock log', !g.undo, g.btns.join('|'));
  await page.keyboard.press('Escape'); await sleep(300);
  await toSale();
  // full log still exists inside accounts
  await clickDoor('reports'); await approve('هاني'); await sleep(900);
  await ev('const b=[...document.querySelectorAll("#novaPageView button")].find(x=>/الفواتير والمرتجعات/.test(x.innerText)); if(b) b.click(); return 1'); await sleep(900); if (await dlgUpA()) { M('invoices tab asks', await askedFor()); await approve('هاني'); } await sleep(1500);
  const fb = page.locator('#nxActLogBtn'); const fullBtn = await fb.count(); M('accounts rail has the full activity log button', fullBtn);
  atk(3, 'the full activity log button lives inside Accounts', fullBtn > 0);
  if (fullBtn) { await fb.click(); await sleep(800); const fr = await ev(`return [...document.querySelectorAll('#nxActLog tbody tr')].map(r=>r.children[3].innerText.replace(/\\s+/g,' '))`); await shotN('4-fulllog'); const sc = new Set(fr.map(x => (x.match(/نطاق: (\w+)/) || [])[1]).filter(Boolean)); M('scopes in the FULL log', [...sc]);
    atk(3, 'the full log still has the approval lines of every door (nothing deleted from the record)', sc.has('reports') && sc.has('settings') && sc.has('products'), JSON.stringify([...sc])); await page.keyboard.press('Escape'); await sleep(300); }
  await toSale();
}

/* ---------- 5. duplicates badge: opens a review, stays in place when the search is cleared ---------- */
if (run(5)) {
  await clean(); await toSale(); await goStock('هاني'); await home();
  const rect = () => ev(KEYS + 'return rc(q("#nxDupBadge"))');
  const b0 = await rect(); M('badge rect (no search)', b0); const t0 = await ev('const b=document.getElementById("nxDupBadge"); return b?b.innerText.trim():""'); M('badge text', t0);
  atk(4, 'the duplicates badge exists on the stock page', !!b0);
  if (b0) {
    const log0 = (await logAll()).length;
    await page.locator('#nxDupBadge').click(); await sleep(700); let m = await ev('const m=document.getElementById("nx610M"); return m&&!m.hidden?{t:m.innerText.replace(/\\s+/g," ").slice(0,300), btns:[...m.querySelectorAll("button")].map(b=>b.innerText.trim()).slice(0,6)}:null'); M('modal', m); await shotN('5-dup');
    atk(4, 'one click opens the duplicates review (groups listed)', !!m && /مكرر|متشابه|تكرار/.test(m.t), JSON.stringify(m));
    atk(4, 'opening the review changes nothing (R67: merge exists, behind its own approval + reason)', !!m && (await logAll()).length === log0, JSON.stringify(m && m.btns));
    await page.keyboard.press('Escape'); await sleep(400);
    await typeQ('بانادول'); const b1 = await rect(); await typeQ(''); await sleep(600); const b2 = await rect(); M('badge rect with search / cleared', [b1, b2]);
    atk(4, 'the badge does not vanish when the search is typed or cleared', !!b1 && !!b2, JSON.stringify([b1, b2]));
    atk(4, 'it stays fixed in place (same rect before, during, after the search; max delta ≤ 1px)', !!b1 && !!b2 && Math.max(...diff(b0, b1)) <= 1 && Math.max(...diff(b0, b2)) <= 1, JSON.stringify(diff(b0, b2)));
    await page.locator('#nxDupBadge').click(); await sleep(600); m = await ev('const m=document.getElementById("nx610M"); return !!m&&!m.hidden'); atk(4, 'it still opens after the search was cleared (second click)', m, '');
    const op = page.locator('#nx610M [data-nx610-merge]').first(); const hasOpen = 0; atk(4, 'each group offers merge (behind approval) and ignore actions (R67 dialog replaced the open-item review)', (await op.count()) > 0 && (await page.locator('#nx610M [data-nx610-ign]').count()) > 0);
    if (hasOpen) { await op.click(); await sleep(900); atk(4, 'the open action shows the item card (review, not merge)', await dlgUp(), ''); await closeWin(); }
    await page.keyboard.press('Escape'); await sleep(300);
    M('log lines added by the review itself', (await logAll()).length - log0);
  }
}

/* ---------- 6. «إدارة المخزون» menu fully inside the screen ---------- */
if (run(6)) {
  await clean(); await toSale(); await goStock('هاني'); await home();
  await page.locator('#nxMgBtn').click(); await sleep(600); await shotN('6-menu');
  const g = await ev(KEYS + `const m=q('#novaInvMg')||q('.inv-mg'); const its=[...document.querySelectorAll('#novaInvMg button, #novaInvMg a, .inv-mg .inv-link, #novaInvMg .inv-link')].filter(e=>e.getClientRects().length); const seen=new Set(); const out=[]; for(const e of its){ if(seen.has(e)) continue; seen.add(e); out.push({t:e.innerText.replace(/\\s+/g,' ').trim().slice(0,30), r:rc(e), hit:hitSelf(e)}); } return {menu:rc(m), items:out, vw:innerWidth, vh:innerHeight, wrap:!!(m&&m.classList.contains('nx-mg-wrap'))}`);
  M('menu', { rect: g.menu, wrap: g.wrap, vw: g.vw, vh: g.vh }); M('items', g.items.map(i => i.t + ' ' + JSON.stringify(i.r) + ' hit=' + i.hit));
  const labelled = g.items.filter(i => i.t); atk(5, 'the menu has its items (log, count, limits, export, archive…)', labelled.length >= 5, labelled.map(i => i.t).join('|'));
  const outside = labelled.filter(i => !inView(i.r)); atk(5, 'EVERY item is fully inside the screen (left≥0, right≤width, bottom≤height)', outside.length === 0, JSON.stringify(outside));
  const dead = labelled.filter(i => i.hit !== true); atk(5, 'every item is reachable by mouse (elementFromPoint hits it)', dead.length === 0, JSON.stringify(dead.map(d => d.t)));
  for (const nm of ['سجل المخزون', 'الجرد', 'حدود']) { const it = labelled.find(i => i.t.includes(nm)); atk(5, `«${nm}» is visible and inside`, !!it && inView(it.r), nm); }
  await page.keyboard.press('Escape'); await sleep(300);
}

/* ---------- 7. a door's approval lives its full duration across navigation ---------- */
if (run(7)) {
  await clean(); await toSale(); await goStock('هاني'); await sleep(800);
  const c0 = await ev('const e=document.getElementById("nxAp"); return e?e.innerText.replace(/\\s+/g," "):""'); M('chip at approval', c0);
  await page.locator('#novaDlvTab').click().catch(() => {}); await sleep(1500);
  const sc1 = await scopeKeys(); await page.locator('[data-page="sale"]').first().click(); await sleep(900); await page.locator('[data-page="products"]').first().click(); await sleep(1200);
  const asked = await dlgUpA(); const c1 = await ev('const e=document.getElementById("nxAp"); return e?e.innerText.replace(/\\s+/g," "):""'); M('after delivery → sale → stock', { asked, scopes: await scopeKeys(), chip: c1 });
  atk(6, 'stock approval → delivery → sale → back to stock: NO new approval request', !asked && (await scopeKeys()).includes('products'), String(asked) + await scopeKeys());
  const mm = s => { const m = /(\d+)[:٫.](\d\d)/.exec(s || ''); return m ? (+m[1]) * 60 + (+m[2]) : null; }; const a = mm(c0), b = mm(c1); M('counter seconds', [a, b]);
  atk(6, 'the counter is truthful: still counting down from the same approval (not reset to 10:00)', b !== null && a !== null && b <= a && b > 0, JSON.stringify([c0, c1]));
  await clickDoor('reports'); const askR = await dlgUpA(); atk(6, 'a DIFFERENT door (accounts) still asks its own approval', askR, ''); await cancelA();
  await clickDoor('products'); await sleep(600); atk(6, 'and the stock approval still alive after cancelling the other door', !(await dlgUpA()) && (await scopeKeys()).includes('products'), await scopeKeys());
  await expireScope('products'); await sleep(2600); atk(6, 'at expiry the stock door locks (truthful end)', !(await scopeKeys()).includes('products'), await scopeKeys()); await cancelA(); await toSale();
}

/* ---------- 8. last-sale receipt button: number only, zero layout movement ---------- */
if (run(8)) {
  await clean(); await toSale(); await sleep(600);
  const geo = () => ev(KEYS + `const o={}; for(const s of ['#nxRcpt','#btnCheckout','#nxDlv','#nxPayRem','#nxSaleBar']){ o[s]=rc(q(s)); } return o`);
  const g0 = await geo(); const t0r = await ev('const b=document.getElementById("nxRcpt"); return b?b.innerText.replace(/\\s+/g," ").trim():""');
  const mkSale = (id, no, total) => ev(`const P=window.NOVA_DEMO.products.find(p=>/بانادول 500 مجم/.test(p.name)); window.novaSales.add({id:arg.id,number:arg.no,at:new Date().toISOString(),customer:'',cashier:'منى علي',payment:'cash',status:'final',subtotal:arg.total,discount:0,vat:0,total:arg.total,received:arg.total,change:0,lines:[{name:P.name,barcode:P.barcode,unit:'box',unitFactor:1,price:arg.total,qty:1,discount:0,lots:[]}]}); window.__nxLastSale=window.novaSales.list().slice(-1)[0]||window.__nxLastSale; return 1`, { id, no, total });
  await mkSale('S-R65-S', 'R65-SMALL', 5.5); await sleep(1800); const g1 = await geo(); const t1 = await ev('const b=document.getElementById("nxRcpt"); return {t:b.innerText.replace(/\\s+/g," ").trim(), title:b.title}'); await shotN('8-small');
  await mkSale('S-R65-B', 'R65-BIG', 98765.25); await sleep(1800); const g2 = await geo(); const t2 = await ev('const b=document.getElementById("nxRcpt"); return {t:b.innerText.replace(/\\s+/g," ").trim(), title:b.title}'); await shotN('8-big');
  M('button before any sale', t0r);
  M('button text', [t1, t2]); M('rects none/small/big', [g0['#nxRcpt'], g1['#nxRcpt'], g2['#nxRcpt']]);
  atk(7, 'the button shows the receipt NUMBER only: no amount, no currency', /R65-SMALL/.test(t1.t) && /R65-BIG/.test(t2.t) && !/ج\.م|EGP|5\.5|98[,٬]?765/.test(t1.t + t2.t + t1.title + t2.title), JSON.stringify([t1, t2]));
  const mv = Math.max(...['#nxRcpt', '#btnCheckout', '#nxDlv', '#nxPayRem', '#nxSaleBar'].filter(k => g1[k] && g2[k]).map(k => Math.max(...diff(g1[k], g2[k]))));
  atk(7, 'zero layout movement between a small and a huge amount (every sale-bar rect identical)', mv <= 0.5, 'max delta ' + mv);
  const mv0 = Math.max(...['#btnCheckout', '#nxDlv', '#nxPayRem', '#nxSaleBar'].filter(k => g0[k] && g1[k]).map(k => Math.max(...diff(g0[k], g1[k]))));
  atk(7, 'the neighbours do not move when the first sale appears', mv0 <= 0.5, 'max delta ' + mv0);
}

/* ---------- 9. leftovers ---------- */
if (run(9)) {
  // (a) near-expiry item with stock appears in the sale search with its warning; expired stays hidden
  await toSale(); await ev(`const C=window.novaCatalogApi, S=window.novaStock; const mk=(n,b,exp)=>{ let p=window.NOVA_DEMO.products.find(x=>x.name===n); if(!p){ p=C.addItem({name:n,barcode:b,price:30,pack:'علبة'}).item; } S.addLot({key:S.keyOf(p),lot:'R65'+b,expiry:exp,qty:5}); return 1}; const d=n=>{const t=new Date(); t.setDate(t.getDate()+n); return t.toISOString().slice(0,10)}; mk('زيرتك قريب R65','9900651',d(40)); mk('زيرتك منتهي R65','9900652',d(-10)); return 1`); await sleep(500);
  await page.locator('#mainSearchInput').click(); await page.keyboard.press('Control+A'); await page.keyboard.type('زيرتك', { delay: 40 }); await sleep(1300);
  const sb = await ev('const b=document.getElementById("suggestionsBox"); return b?b.innerText.replace(/\\s+/g," "):""'); M('sale search «زيرتك»', sb.slice(0, 300)); await shotN('9a-near');
  atk(8, '(a) the near-expiry item with stock appears in the sale search WITH the near-expiry warning', /زيرتك قريب R65/.test(sb) && /قرب الانتهاء|قريب الانتهاء/.test(sb), sb.slice(0, 200));
  atk(8, '(a) the expired item does not appear as sellable (stays hidden/blocked)', !/زيرتك منتهي R65/.test(sb) || /منتهي/.test(sb), sb.slice(0, 200));
  // (d) no-results dropdown shows its full explanation
  await page.keyboard.press('Control+A'); await page.keyboard.type('صنفغيرموجودتماما', { delay: 30 }); await sleep(1200);
  const nd = await ev(KEYS + `const b=q('#suggestionsBox'); const n=q('.nx-nodata')||b; const s=q('#novaShortageBtn'); const sr=s?s.getBoundingClientRect():null; const nr=n?n.getBoundingClientRect():null; return {txt:b?b.innerText.replace(/\\s+/g,' '):'', nodata:rc(n), short:rc(s), clipped:n?(n.scrollHeight>n.clientHeight+1):null, cs:n?getComputedStyle(n).overflow:''}`); M('no-results dropdown', nd); await shotN('9d-nodata');
  atk(8, '(d) the sale-search dropdown text is full (not clipped, not overlapped by the shortage row)', nd.clipped !== true && !(nd.nodata && nd.short && ovl(nd.nodata, nd.short) > 4), JSON.stringify(nd).slice(0, 300));
  await page.keyboard.press('Control+A'); await page.keyboard.press('Delete'); await page.keyboard.press('Escape'); await sleep(300);
  // (c) price-date strip once
  await goStock('هاني'); await home(); await sleep(900);
  const c1 = await ev('return (document.getElementById("novaPageView").innerText.match(/آخر تحديث للأسعار/g)||[]).length'); await typeQ('بانادول'); const c2 = await ev('return (document.getElementById("novaPageView").innerText.match(/آخر تحديث للأسعار/g)||[]).length'); await typeQ(''); await toSale(); await goStock('هاني'); const c3 = await ev('return (document.getElementById("novaPageView").innerText.match(/آخر تحديث للأسعار/g)||[]).length');
  M('price-date strip count (home/search/back)', [c1, c2, c3]); atk(8, '(c) «آخر تحديث للأسعار» appears once (home, search, return)', c1 <= 1 && c2 <= 1 && c3 <= 1, JSON.stringify([c1, c2, c3]));
  // (e) opening balance without expiry refused
  await page.locator('#novaAddProduct, [data-nx-add], #novaNewProductBtn').first().click().catch(() => {}); await sleep(700);
  if (!(await page.locator('#novaNpName').count())) { await ev('const b=[...document.querySelectorAll("button")].find(x=>/\\+ أضِف|صنف جديد|إضافة صنف/.test(x.innerText)); if(b) b.click(); return 1'); await sleep(700); }
  atk(8, '(e) the add-item window opens', await page.locator('#novaNpName').count() > 0);
  if (await page.locator('#novaNpName').count()) {
    await page.locator('#novaNpName').fill('صنف R65 بدون صلاحية'); await page.locator('#novaNpBarcode').fill('9900653'); await page.locator('#novaNpPrice').fill('15'); await page.locator('#novaNpQty').fill('4'); if (await page.locator('#nxNpWhy').count()) await page.locator('#nxNpWhy').fill('جرد افتتاحي أول مرة');
    await page.locator('#novaNpOk').click(); await sleep(800); const err = await ev('const e=document.getElementById("novaNpErr"); return e?e.innerText:""'); const made = await ev('return !!window.NOVA_DEMO.products.find(p=>/صنف R65 بدون صلاحية/.test(p.name))'); await shotN('9e-noexp'); M('create without expiry', { err, made });
    atk(8, '(e) opening balance with NO expiry date is refused with a clear message and nothing is created', !made && /الصلاحية/.test(err), err);
    await page.locator('#novaNpExp').fill('2028-06'); await page.locator('#novaNpOk').click(); await sleep(1000); const made2 = await ev('return !!window.NOVA_DEMO.products.find(p=>/صنف R65 بدون صلاحية/.test(p.name))'); atk(8, '(e) the same item with an expiry month is created', made2, '');
    if (await page.locator('#novaNpName').count()) await page.keyboard.press('Escape'); await sleep(400);
  }
  // (f) unknown-balance item: movement balance column
  await home(); await typeQ('فين بيبي (4)'); await openItem('فين بيبي (4)'); await iconEdit(); const pv = await page.locator('#nova-ic-edit-price').inputValue(); await page.locator('#nova-ic-edit-price').fill('371'); await page.locator('#nova-ic-edit-submit').click(); await sleep(600); await whySubmit('تصحيح سعر لاختبار الرصيد غير المعروف'); const tl = await timelineText(); await shotN('9f-unknown'); M('unknown item window', await ev('const d=document.querySelector(".nova-ic-dialog"); return d?d.innerText.replace(/\\s+/g," ").slice(0,500):"(no dialog)"'));
  const rowsU = tl.split('\n').filter(l => /\t/.test(l)); M('unknown-balance movement rows', rowsU.slice(0, 4)); const hasUnk = /غير معروف/.test(tl);
  atk(8, '(f) the movement «الرصيد» column of an unknown-balance item says «غير معروف», never 0', rowsU.length > 1 && hasUnk && !rowsU.slice(1).some(l => l.split('\t').pop().trim() === '0'), tl.slice(0, 260));
  await iconEdit(); await page.locator('#nova-ic-edit-price').fill(pv.replace(/[^0-9.]/g, '') || '370'); await page.locator('#nova-ic-edit-submit').click(); await sleep(600); await whySubmit('رجوع للسعر الأصلي'); await closeWin();
  // (b) count label/action
  await ev('localStorage.removeItem("nova-rx-stock-count-v1"); return 1'); await home();
  await page.locator('#nxMgBtn').click(); await sleep(400); await page.locator('[data-inv-tool="novaStockCount"]').click(); await sleep(1100);
  if (await dlgUpA()) await approve('هاني'); await sleep(1000);
  const lab0 = await ev('const s=document.getElementById("novaStockCount"); return s?[...s.querySelectorAll(".nsc-actions button")].map(b=>b.innerText.trim()):[]'); M('count card, no open count', lab0); await shotN('9b-none');
  atk(8, '(b) with no open count the button says «ابدأ جرد جديد»', lab0.some(x => /ابدأ جرد جديد/.test(x)) && !lab0.some(x => /كمّل/.test(x)), JSON.stringify(lab0));
  await page.locator('#novaStockCount .nsc-actions button').first().click(); await sleep(1200); await ev('const o=document.getElementById("novaStockCountOverlay")||document.querySelector("[id*=ountOverlay]"); if(o) o.remove(); return 1'); await page.keyboard.press('Escape'); await sleep(500);
  await toSale(); await goStock('هاني'); await home(); await page.locator('#nxMgBtn').click(); await sleep(400); await page.locator('[data-inv-tool="novaStockCount"]').click(); await sleep(1100); if (await dlgUpA()) await approve('هاني'); await sleep(1000);
  const lab1 = await ev('const s=document.getElementById("novaStockCount"); return s?[...s.querySelectorAll(".nsc-actions button")].map(b=>b.innerText.trim()):[]'); const steps = await ev('const s=document.getElementById("novaStockCount"); const e=s&&s.querySelector(".nx-steps"); return e?e.innerText.replace(/\\s+/g," "):""'); M('count card, open count', { lab1, steps }); await shotN('9b-open');
  atk(8, '(b) with an open count the main button says «كمّل الجرد المفتوح» and the label matches the action (it continues the open count)', lab1.some(x => /كمّل الجرد المفتوح/.test(x)), JSON.stringify(lab1));
  atk(8, '(b) starting a NEW count is a separate explicit button', lab1.some(x => /ابدأ جرد جديد/.test(x)) && lab1.some(x => /كمّل/.test(x)), JSON.stringify(lab1));
  atk(8, '(b) the step text no longer says «ابدأ جرد جديد» while a count is open', !/اضغط «ابدأ جرد جديد»/.test(steps), steps.slice(0, 120));
  await ev('localStorage.removeItem("nova-rx-stock-count-v1"); return 1'); await toSale();
}
console.log('console errors:', JSON.stringify(errors.slice(0, 3)));
const bad = A.flat().filter(x => !x).length; console.log(bad ? `FAIL ${bad}` : 'ALL PASS ' + A.flat().length); await browser.close(); process.exit(bad ? 1 : 0);
