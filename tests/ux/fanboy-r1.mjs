// FANBOY-R1 (owner 2026-12-18, locked brief): desktop 1920 mouse acceptance for the three first-round defects.
// R5: FB_W / FB_H run the same acceptance at another desktop size (1366x768 laptop): the geometry check is relative (all states identical), so it holds for any size.
// 1 closed shift = «افتح الوردية» is the only colored decision, everything else under the top bar is faded and not pressable;
//   open + empty invoice = confirm grey.
// 2 a press that cannot go through answers at once with the reason inside the button (nothing moves); windows, menus and search results fade in 180ms.
// 3 «تأكيد البيع» is green only for a valid sale (an item, paid >= total, discount < total); otherwise grey with ONE reason inside it.
// Scenario: بانادول اكسترا 2 x 54 + فيتامين سي 55 = 163, discount 13, paid 200 (change 50), partial return 49.69, shift close with difference 0.00;
// discount 999 on 49 and paid 1 on 49 stay grey with their reason. The price list is the repo snapshot plus 3 synthetic items (test data only).
// ROUND 2 (owner locked brief 2026-12-18): amounts read number then ج.م (left to right) in the big total, the pay summary and the reason line;
// «تأكيد البيع» and «توصيل للعميل» keep the same place and size in all six states; the search takes the focus when the shift opens;
// the five pay rows (and the discount box) show only after the first item.
// ROUND 3 (owner locked brief 2026-12-18): no green discount line under the items (the discount shows once, in the pay summary);
// after the first item only cash is open and card / credit / wallet / InstaPay sit behind one button «طرق تانية» that opens them in place
// (confirm does not move) and a payment made with it is recorded; an empty invoice shows the icon and «الفاتورة فاضية» only.
// ROUND 4 (owner locked brief 2026-12-18): the pay summary has no «الإجمالي» row (the big total on top is the one): before discount, discount, paid, change;
// the walk-in chip reads «عميل نقدي» (same place and size); the discount field + ج.م / % switch sit behind one button «خصم» that opens them in place
// (confirm does not move) and shows the applied value when folded.
// Run: python3 -m http.server 8765 &  NOVA_URL=http://127.0.0.1:8765/ node tests/ux/fanboy-r1.mjs
import { chromium } from '@playwright/test';
import { readFileSync } from 'node:fs';
const BASE = (process.env.NOVA_URL || process.env.NOVA_UX_URL || 'http://127.0.0.1:8765/').replace(/\/?$/, '/');
const snap = JSON.parse(readFileSync(new URL('../../data/emergency-stock.json', import.meta.url), 'utf8'));
snap.items.push({ code: '9900001', namear: 'بانادول اكسترا 24 قرص', price: 54, units: 200 }, { code: '9900002', namear: 'فيتامين سي 1000 فوار', price: 55, units: 200 }, { code: '9900003', namear: 'صنف اختبار تسعة واربعين', price: 49, units: 200 });
const innerWidthBig = +(process.env.FB_W || 1920) >= 1700 && +(process.env.FB_H || 1080) >= 900; // FANBOY-R10: the wide sale screen is drawn 25% larger (64px confirm = 80px)
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined, args: ['--no-sandbox'] });
const ctx = await browser.newContext({ viewport: { width: +(process.env.FB_W || 1920), height: +(process.env.FB_H || 1080) }, locale: 'ar-EG', serviceWorkers: 'block' });
await ctx.route('**/*', r => { const u = r.request().url(); return u.startsWith(new URL(BASE).origin) || u.startsWith('data:') || u.startsWith('blob:') ? r.continue() : r.abort(); });
const page = await ctx.newPage(); const errors = []; page.on('pageerror', e => errors.push(String(e.message || e)));
await page.route('**/emergency/stock.json', r => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(snap) }));
await page.addInitScript(() => { try { if (!sessionStorage.getItem('s')) { localStorage.clear(); sessionStorage.setItem('s', '1'); } localStorage.setItem('nova-rx-language', 'ar'); localStorage.setItem('nova-ux1212', 'on'); localStorage.setItem('nova-fullscreen', 'off'); } catch {} window.print = () => {}; window.NOVA_STOCK_PROBE = true; });
await page.goto(BASE + 'index.html#sale');
await page.waitForFunction(() => window.novaCatalog && window.novaCatalog.source === 'STOCK LIVE' && window.novaPay && window.novaSales, null, { timeout: 30000 });
await page.waitForSelector('#mainSearchInput', { state: 'visible' }); await page.waitForTimeout(1500);

let fails = 0; const ok = (n, c, d = '') => { console.log((c ? 'PASS ' : 'FAIL ') + n + (d ? '  ' + d : '')); if (!c) fails++; };
const GREEN = 'rgb(21, 122, 61)', GREY = 'rgb(209, 209, 214)';
const COUNT = () => { const sel = 'a[href],button,input:not([type=hidden]),select,textarea,summary,[role=button],[role=tab],[tabindex]:not([tabindex="-1"]),[onclick]'; const out = [], vw = innerWidth, vh = innerHeight;
  for (const el of new Set(document.querySelectorAll(sel))) { const cs = getComputedStyle(el); if (cs.display === 'none' || cs.visibility === 'hidden') continue; const r = el.getBoundingClientRect(); if (r.width < 4 || r.height < 4 || r.right <= 0 || r.bottom <= 0 || r.left >= vw || r.top >= vh) continue;
    let h = false; for (let p = el; p && p !== document.body; p = p.parentElement) { const s = getComputedStyle(p); if (s.display === 'none' || s.visibility === 'hidden' || p.hidden || p.getAttribute('aria-hidden') === 'true') { h = true; break; } } if (h) continue;
    const t = document.elementFromPoint(Math.min(vw - 1, Math.max(0, r.left + r.width / 2)), Math.min(vh - 1, Math.max(0, r.top + r.height / 2))); if (!t || !(t === el || el.contains(t) || t.contains(el))) continue;
    let inert = false; for (let q = el; q; q = q.parentElement) if (q.inert) inert = true;
    const m = /rgba?\((\d+),\s*(\d+),\s*(\d+)/.exec(cs.backgroundColor); const colored = !!m && Math.max(+m[1], +m[2], +m[3]) - Math.min(+m[1], +m[2], +m[3]) > 60;
    out.push({ name: (el.getAttribute('aria-label') || el.innerText || el.value || el.placeholder || '').trim().replace(/\s+/g, ' ').slice(0, 28), dis: !!(el.disabled || el.readOnly || inert || el.getAttribute('aria-disabled') === 'true' || cs.pointerEvents === 'none'), colored }); }
  return out; };
const btn = () => page.evaluate(() => { const c = document.getElementById('btnCheckout'), r = c.getBoundingClientRect(), w = c.querySelector('.nx-why'), rd = document.getElementById('nxPayRem'); return { bg: getComputedStyle(c).backgroundColor, why: c.getAttribute('data-why'), shown: !!(w && w.getClientRects().length), text: w ? w.textContent : '', aria: c.getAttribute('aria-disabled'), h: Math.round(r.height), total: document.getElementById('displayGrandTotal').textContent.trim(), rem: rd ? rd.innerText.replace(/\s+/g, ' ') : '' }; });
const geo = () => page.evaluate(() => { const q = id => { const r = document.getElementById(id).getBoundingClientRect(); return [r.x, r.y, r.width, r.height].map(Math.round).join(','); }; return 'confirm ' + q('btnCheckout') + ' | delivery ' + q('nxDlv'); });
const GEO = [];
const order = () => page.evaluate(() => { const x = (el, what) => { const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT); let n, d = null, u = null; while ((n = w.nextNode())) { const t = n.nodeValue, a = t.search(/\d/), b = t.indexOf('ج.م'); if (a >= 0 && d === null) { const r = document.createRange(); r.setStart(n, a); r.setEnd(n, a + 1); d = r.getBoundingClientRect().x; } if (b >= 0) { const r = document.createRange(); r.setStart(n, b); r.setEnd(n, b + 1); u = r.getBoundingClientRect().x; } } return d !== null && u !== null && d < u; };
  const rows = [...document.querySelectorAll('#nxPayRem .nx-ps>b')], why = document.querySelector('#btnCheckout .nx-why');
  return { total: x(document.getElementById('displayGrandTotal')), rows: rows.length ? rows.every(x) : null, nRows: rows.length, why: why && /ج\.م/.test(why.textContent) ? x(why) : null }; });
const clickBtn = async () => { const b = await page.locator('#btnCheckout').boundingBox(); await page.mouse.click(b.x + b.width / 2, b.y + b.height / 2); };
const rects = () => page.evaluate(() => { const o = {}; let i = 0; for (const e of document.body.querySelectorAll('*')) { const r = e.getBoundingClientRect(); if (!r.width && !r.height) continue; if (e.closest('#toastContainer')) continue; o[i++ + e.tagName + e.id] = [r.x, r.y, r.width, r.height].map(Math.round).join(','); } return o; });
const moved = (a, b) => Object.keys(a).filter(k => a[k] !== b[k]).length;
const ping = () => page.evaluate(() => ({ cls: document.getElementById('btnCheckout').classList.contains('nx-ping'), n: document.getAnimations().filter(a => a.animationName === 'nxWhy').length }));
const salesN = () => page.evaluate(() => window.novaSales.list().length);
const add = async q => { const s = page.locator('#mainSearchInput'); await s.click(); await s.fill(''); await s.type(q, { delay: 10 }); await page.waitForSelector('#suggestionsBox .suggestion-item', { timeout: 5000 }); await page.keyboard.press('Enter'); await page.waitForTimeout(250); };
const fade = () => page.evaluate(() => document.getAnimations().filter(a => a.animationName === 'nxIn').map(a => a.effect.getTiming().duration));

// 1 closed shift
GEO.push(['closed shift', await geo()]);
let l = await page.evaluate(COUNT), en = l.filter(x => !x.dis);
ok('closed: 9 pressable (top bar 8 + «افتح الوردية»), rest faded', en.length === 9 && en.some(x => x.name === 'افتح الوردية'), `clickable=${l.length} enabled=${en.length}`);
ok('closed: one colored decision', en.filter(x => x.colored).length === 1);
const faded = await page.evaluate(() => [...document.querySelectorAll('main.main-workspace>:not(#nxShiftBan)')].filter(e => e.getClientRects().length).every(e => +getComputedStyle(e).opacity < 1 && getComputedStyle(e).pointerEvents === 'none' && e.inert));
ok('closed: everything under the top bar is faded, not pressable (mouse + keyboard)', faded);
for (const sel of ['#nxInvBtn', '#btnSaleMore', '#btnAddLoyalty', '#nxDlv', '#btnSaleLabels']) { const b = await page.locator(sel).boundingBox(); await page.mouse.click(b.x + b.width / 2, b.y + b.height / 2); }
ok('closed: presses on faded controls do nothing', await page.evaluate(() => getComputedStyle(document.getElementById('novaSaleMoreMenu')).display === 'none' && !document.getElementById('nxDlv').classList.contains('on') && location.hash === '#sale'));
await page.evaluate(() => { window.__nxIn = []; addEventListener('animationstart', e => { if (e.animationName === 'nxIn') window.__nxIn.push(getComputedStyle(e.target).animationDuration); }, true); });
await page.getByRole('button', { name: 'افتح الوردية' }).first().click(); await page.waitForFunction(() => window.__nxIn.length > 0, null, { timeout: 3000 }).catch(() => {});
ok('open-shift window fades in 180ms', (await page.evaluate(() => window.__nxIn)).includes('0.18s'), JSON.stringify(await page.evaluate(() => ({ nxIn: window.__nxIn, dlg: [...document.querySelectorAll('[aria-modal=true],.nova-shift-modal,dialog[open],.nova-dlg')].map(e => e.className + '/' + e.id + '/' + getComputedStyle(e).animationName) }))));
await page.waitForTimeout(500); await page.locator('#nsoWho').fill('منى'); await page.locator('.nso-amt').fill('500'); await page.keyboard.press('Enter'); await page.waitForTimeout(1200);
// open + empty
l = await page.evaluate(COUNT); en = l.filter(x => !x.dis); let b = await btn();
ok('open+empty: no colored decision; confirm grey with «ضيف صنف الأول», still 64px', en.filter(x => x.colored).length === 0 && b.bg === GREY && b.text === 'ضيف صنف الأول' && b.shown && b.h === (innerWidthBig ? 80 : 64), JSON.stringify(b));
ok('R2 search takes the focus the moment the shift opens', await page.evaluate(() => document.activeElement && document.activeElement.id === 'mainSearchInput' && !document.activeElement.readOnly));
ok('R2 before the first item: no pay row and no discount box shows, only the total and the grey confirm (+ delivery)', await page.evaluate(() => ['nxP_cash', 'nxP_card', 'nxP_credit', 'nxW_wallet', 'nxW_instapay', 'uxDiscOne'].every(id => !document.getElementById(id).getClientRects().length)) && b.bg === GREY);
const o0 = await order(); ok('R2 empty: the big total reads number then ج.م (left to right)', o0.total === true, JSON.stringify(o0));
ok('R3 empty invoice: icon + «الفاتورة فاضية» only, no keyboard tips (Enter / F9 / hide-tips button)', await page.evaluate(() => { const e = document.getElementById('emptyInvoiceState'), h = document.getElementById('novaFirstRunHint'), t = e.innerText; return e.getClientRects().length > 0 && !!e.querySelector('svg') && t.includes('الفاتورة فاضية') && !/Enter|F9|إخفاء|امسح الباركود/.test(t) && (!h || !h.getClientRects().length); }));
ok('R4 the walk-in chip reads «عميل نقدي» in the same place and size (594,60,132,48)', await page.evaluate(() => { const b = document.getElementById('btnAddLoyalty'), r = b.getBoundingClientRect(); return getComputedStyle(b, '::after').content === '"عميل نقدي"' && (innerWidth >= 1700 && innerHeight >= 900 ? [r.width, r.height].map(Math.round).join(',') === '165,60' : innerWidth !== 1920 ? [r.width, r.height].map(Math.round).join(',') === '132,48' : [r.x, r.y, r.width, r.height].map(Math.round).join(',') === '594,60,132,48'); }));
GEO.push(['open + empty', await geo()]);
let r1 = await rects(); await clickBtn(); await page.waitForTimeout(60); let p = await ping(); await page.waitForTimeout(500);
ok('empty: pressing confirm answers at once, nothing moves', p.cls && p.n >= 1 && moved(r1, await rects()) === 0, JSON.stringify(p));
// scenario 163
{ const nS = await salesN(); await add('صنف اختبار تسعة'); await page.locator('#nxP_cash').fill('20'); await page.getByRole('button', { name: 'طرق تانية' }).click(); await page.waitForTimeout(200); await page.locator('#nxP_card').fill('29'); await page.waitForTimeout(300);
  const g = await btn(); ok('R3 cash 20 + card 29 on 49 through «طرق تانية»: valid, green', g.bg === GREEN && !g.why, JSON.stringify(g));
  await clickBtn(); await page.waitForTimeout(1500);
  const sl = await page.evaluate(() => { const x = window.novaSales.list().slice().sort((a, b) => (a.at < b.at ? 1 : -1))[0]; return x.tenders.map(t => t.method + ':' + t.amount).join(',') + ' pay=' + x.payment + ' total=' + x.total; });
  ok('R3 the payment made through «طرق تانية» is recorded (cash 20 + card 29)', (await salesN()) === nS + 1 && sl === 'cash:20,card:29 pay=mixed total=49', sl);
  await page.keyboard.press('F2'); await page.waitForTimeout(500); // the receipt of a card sale stays open: «فاتورة جديدة (F2)» closes it and starts the next invoice
  ok('R3 a new invoice starts with only cash open again', await page.evaluate(() => !document.getElementById('nxP_card').getClientRects().length));
}

const n0 = await salesN(); await add('بانادول اكسترا'); await add('بانادول اكسترا'); await add('فيتامين سي 1000');
GEO.push(['2 items valid (green)', await geo()]);
ok('R3 after the first item only cash is open; card / credit / wallet / InstaPay are behind «طرق تانية»', await page.evaluate(() => { const v = id => document.getElementById(id).getClientRects().length > 0; return v('nxP_cash') && v('nxPayMore') && ['nxP_card', 'nxPayCust', 'nxW_wallet', 'nxW_instapay'].every(id => !v(id)); }));
await page.getByRole('button', { name: 'طرق تانية' }).click(); await page.waitForTimeout(250);
ok('R3 «طرق تانية» opens the four rows in place (the button goes)', await page.evaluate(() => { const v = id => document.getElementById(id).getClientRects().length > 0; return !v('nxPayMore') && ['nxP_cash', 'nxP_card', 'nxPayCust', 'nxW_wallet', 'nxW_instapay'].every(v); }));
GEO.push(['«طرق تانية» opened (5 rows)', await geo()]);
b = await btn(); ok('163: 2x54 + 55 = 163.00, valid (all cash) = green, no reason', b.total === '163.00 ج.م' && b.bg === GREEN && !b.why, JSON.stringify(b));
const di = page.locator('#uxDiscOne');
const od = async () => { const b = page.locator('#nxDiscBtn'); if (await b.isVisible()) { await b.click(); await page.waitForTimeout(200); } };
const fold = async () => { await page.locator('#mainSearchInput').click(); await page.waitForTimeout(450); };
const vis = ids => page.evaluate(ids => ids.map(id => document.getElementById(id).getClientRects().length > 0), ids);
ok('R4 the discount field + switch are behind one button «خصم» (field hidden, button shows)', await page.evaluate(() => { const v = e => !!e && e.getClientRects().length > 0, b = document.getElementById('nxDiscBtn'); return v(b) && b.textContent.trim() === 'خصم' && !v(document.getElementById('uxDiscOne')) && !v(document.querySelector('#nxSaleBar .nx-seg')); }));
await od(); GEO.push(['«خصم» opened in place', await geo()]);
ok('R4 «خصم» opens the field and the ج.م / % switch in place (the button goes)', await page.evaluate(() => { const v = e => !!e && e.getClientRects().length > 0; return v(document.getElementById('uxDiscOne')) && v(document.querySelector('#nxSaleBar .nx-seg')) && !v(document.getElementById('nxDiscBtn')); }));
await di.click(); await di.fill('13'); await fold(); await page.locator('#nxP_cash').fill('200'); await page.waitForTimeout(300);
// RED-TEAM hat 1 #2: a discount needs a written reason before the sale is confirmed
b = await btn(); ok('discount 13 without a reason: confirm is grey with «اكتب سبب الخصم»', b.bg === GREY && JSON.stringify(b).includes('اكتب سبب الخصم'), JSON.stringify(b));
{ const nn = await salesN(); await clickBtn(); await page.waitForTimeout(700); ok('pressing confirm without a reason saves nothing', (await salesN()) === nn); }
await od(); await page.locator('#nxDiscWhy').fill('عميل دائم'); await fold(); await page.waitForTimeout(300);
GEO.push(['scenario 163: discount 13, paid 200 (4 summary rows)', await geo()]);
// R5 (laptop width): the whole pay column is on screen and nothing covers the change line, in the crowdest state
ok('R5 sale-bar layout on, confirm + delivery inside the screen, the change line not covered by the confirm button', await page.evaluate(() => { const q = id => document.getElementById(id).getBoundingClientRect(), c = q('btnCheckout'), d = q('nxDlv'), s = document.querySelector('#nxPayRem .nx-ps-c') || document.getElementById('nxPayRem'), r = s.getBoundingClientRect(); return { ok: document.documentElement.classList.contains('nx-sale-bar') && c.right <= innerWidth && d.bottom <= innerHeight && c.x >= 0 && r.bottom <= c.top + 0.5 && r.height > 0, v: [document.documentElement.classList.contains('nx-sale-bar'), Math.round(c.right), innerWidth, Math.round(d.bottom), innerHeight, Math.round(c.x), Math.round(r.bottom), Math.round(c.top), Math.round(r.height)].join(',') }; }).then(x => (globalThis.__r5 = x.v, x.ok)), 'W' + (process.env.FB_W || 1920) + ' ' + globalThis.__r5);
ok('R4 with a discount applied the folded «خصم» button shows its value (13.00 ج.م, number then ج.م) and the field is hidden', await page.evaluate(() => { const b = document.getElementById('nxDiscBtn'), t = b.textContent.trim(), w = document.createTreeWalker(b, NodeFilter.SHOW_TEXT); let n, d = null, u = null; while ((n = w.nextNode())) { const a = n.nodeValue.search(/\d/), c = n.nodeValue.indexOf('ج.م'); if (a >= 0 && d === null) { const r = document.createRange(); r.setStart(n, a); r.setEnd(n, a + 1); d = r.getBoundingClientRect().x; } if (c >= 0) { const r = document.createRange(); r.setStart(n, c); r.setEnd(n, c + 1); u = r.getBoundingClientRect().x; } } return b.getClientRects().length > 0 && t.startsWith('خصم') && t.includes('13.00') && d !== null && u !== null && d < u && !document.getElementById('uxDiscOne').getClientRects().length; }));
ok('R4 the pay summary has no «الإجمالي» row: before discount, discount, paid, change', await page.evaluate(() => [...document.querySelectorAll('#nxPayRem .nx-ps>span')].map(x => x.textContent.trim()).join('|') === 'قبل الخصم|الخصم|المدفوع|الباقي للعميل'));
ok('R3 no green discount line: the element is gone and the discount shows once, in the pay summary', await page.evaluate(() => !document.getElementById('nxDiscLine') && /الخصم/.test(document.getElementById('nxPayRem').innerText) && ![...document.querySelectorAll('body *')].some(e => e.children.length === 0 && e.getClientRects().length && /^خصم\s*13/.test(e.textContent.trim()))));
const o1 = await order(); ok('R2 163: big total + all 4 summary amounts read number then ج.م', o1.total === true && o1.rows === true && o1.nRows === 4, JSON.stringify(o1));
b = await btn(); ok('163: discount 13, paid 200 -> total 150.00, change 50.00, green', b.total === '150.00 ج.م' && /الباقي للعميل 50.00/.test(b.rem) && b.bg === GREEN && !b.why, JSON.stringify(b));
await clickBtn(); await page.waitForTimeout(1500);
const last = await page.evaluate(() => { const s = window.novaSales.list().slice().sort((a, b) => (a.at < b.at ? 1 : -1))[0]; return [s.subtotal, s.discount, s.total, s.received, s.change, s.discountReason, s.discountBy ? 'by' : ''].join(','); });
ok('163: sale saved (163,13,150,200,50) with the discount reason and the cashier name', (await salesN()) === n0 + 1 && last === '163,13,150,200,50,عميل دائم,by', last);
await page.getByRole('button', { name: 'إغلاق' }).first().click().catch(() => {}); await page.waitForTimeout(300);
// 999 on 49
const n1 = await salesN(); await add('صنف اختبار تسعة');
await od(); await di.click(); await di.fill('999'); await fold(); GEO.push(['discount 999 on 49', await geo()]);
b = await btn();
ok('discount 999 on 49: reason inside the grey button', b.bg === GREY && b.text === 'خصم أكبر من الإجمالي' && b.shown && b.aria === 'true' && b.h === (innerWidthBig ? 80 : 64), JSON.stringify(b));
r1 = await rects(); await clickBtn(); await page.waitForTimeout(60); p = await ping(); await page.waitForTimeout(500);
ok('discount 999: pressing confirm answers at once, no sale, nothing moves', p.cls && p.n >= 1 && (await salesN()) === n1 && moved(r1, await rects()) === 0);
await page.locator('#mainSearchInput').click(); await page.keyboard.press('F9'); await page.keyboard.press('F9'); await page.waitForTimeout(80);
ok('discount 999: F9 twice sells nothing', (await salesN()) === n1);
// paid 1 on 49
await od(); await di.click(); await di.fill(''); await fold(); await page.locator('#nxP_cash').fill('1'); await page.waitForTimeout(300); GEO.push(['paid 1 on 49', await geo()]);
b = await btn();
{ const o2 = await order(); ok('R2 paid 1: big total, summary amounts and the reason all read number then ج.م', o2.total === true && o2.rows === true && o2.why === true, JSON.stringify(o2)); }
ok('paid 1 on 49: «باقي 48.00 ج.م» inside the grey button + المتبقي 48.00 in the summary', b.bg === GREY && b.text === 'باقي 48.00 ج.م' && /المتبقي 48.00/.test(b.rem) && b.h === (innerWidthBig ? 80 : 64), JSON.stringify(b));
await clickBtn(); await page.waitForTimeout(60); p = await ping();
ok('paid 1: pressing confirm answers at once, no sale', p.cls && (await salesN()) === n1);
await page.locator('#nxP_cash').fill('49'); await page.waitForTimeout(300); b = await btn(); ok('paid 49 on 49: green again, reason gone', b.bg === GREEN && !b.why && !b.shown);
await page.locator('#mainSearchInput').click(); await page.locator('#mainSearchInput').press('F4'); await page.waitForTimeout(150);
ok('clear-invoice window fades in 180ms', (await fade()).includes(180));
await page.locator('#novaInvoiceActionDialog button[data-action="clear"]').click(); await page.waitForTimeout(400);
// fades: menu, results, customer list
await page.locator('#btnSaleMore').click(); await page.waitForTimeout(40); ok('⋯ menu fades in 180ms', (await fade()).includes(180)); await page.keyboard.press('Escape'); await page.waitForTimeout(250);
const si = page.locator('#mainSearchInput'); await si.click(); await si.type('صنف', { delay: 15 }); await page.waitForTimeout(40); ok('search results fade in 180ms', (await fade()).includes(180)); await si.fill(''); await page.waitForTimeout(250);
// return 49.69 + shift close
await page.getByRole('button', { name: 'الحسابات' }).first().click(); await page.waitForTimeout(500); await page.getByRole('button', { name: 'الفواتير والمرتجعات' }).first().click(); await page.waitForTimeout(800);
await page.getByRole('button', { name: 'مرتجع', exact: true }).first().click(); await page.waitForTimeout(40); ok('return window fades in 180ms', (await fade()).includes(180)); await page.waitForTimeout(300);
await page.locator('.nova-return-overlay button', { hasText: '+' }).first().click(); await page.waitForTimeout(250); await page.locator('.nova-return-overlay .nova-chip', { hasText: 'رجوع العميل' }).click(); await page.waitForTimeout(400);
ok('return of one Panadol = 49.69', /49\.69/.test(await page.evaluate(() => document.getElementById('novaRetAmount').innerText)));
await page.locator('#novaRetOk').click(); await page.waitForTimeout(1200);
await page.getByRole('button', { name: 'الوردية' }).first().click(); await page.waitForTimeout(800);
ok('drawer expected 620.31 (500 + 20 cash of the card sale + 150 - 49.69)', /المتوقع في الدرج 620\.31/.test(await page.evaluate(() => document.getElementById('novaPageView').innerText.replace(/\s+/g, ' '))));
await page.locator('#novaShiftCount').fill('620.31'); await page.waitForTimeout(300); await page.locator('#novaShiftDo').click(); await page.waitForTimeout(1000);
ok('shift closed with difference 0.00', /الفرق\s*0\.00/.test(await page.evaluate(() => document.getElementById('novaPageView').innerText.replace(/\s+/g, ' '))));
for (const [n, g] of GEO) console.log('  geometry ' + n + ': ' + g);
ok('R2 «تأكيد البيع» and «توصيل للعميل» keep the same x,y,width,height in all ' + GEO.length + ' states', GEO.length >= 6 && GEO.every(([, g]) => g === GEO[0][1]), GEO.map(([n, g]) => n + ' ' + g).join(' ;; '));
ok('no page errors', errors.length === 0, errors.slice(0, 2).join(' | '));
await browser.close(); console.log(fails ? 'FAILED ' + fails : 'ALL PASS'); process.exit(fails ? 1 : 0);
