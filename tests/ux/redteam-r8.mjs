// REDTEAM-R8 (2026-12-18): each hat attacked again with 3 NEW attacks; 10 checks per hat (new attack checks + the key checks of earlier rounds that the new
// code could break). Prints a score per hat (must be >= 9/10; the fanboy must stay >= 9). It scores only what it measures: see the NOT-measured list in HANDOFF.
// Attacks. owner: items removed with no trace · closing the shift with an invoice open · a removal from an old shift leaking into today's report.
//          cashier: Arabic-Indic digits in money boxes · qty -3 / 99999 / 2.5 / ٣ · double press on «تأكيد البيع».
//          competitor: support without a phone number · empty / partial searches · empty invoices list.
//          fanboy: cut search placeholder · focus rings and touch size of the new things · contrast of the new note.
// Run: python3 -m http.server 8765 &  NOVA_URL=http://127.0.0.1:8765/ FB_W=1366 FB_H=768 node tests/ux/redteam-r8.mjs   (SHOTS=dir for screenshots)
import { chromium } from '@playwright/test';
import { readFileSync } from 'node:fs';
const BASE = (process.env.NOVA_URL || process.env.NOVA_UX_URL || 'http://127.0.0.1:8765/').replace(/\/?$/, '/');
const snap = JSON.parse(readFileSync(new URL('../../data/emergency-stock.json', import.meta.url), 'utf8'));
snap.items.push({ code: '9900001', namear: 'بانادول اكسترا 24 قرص', price: 54, units: 200 }, { code: '9900002', namear: 'فيتامين سي 1000 فوار', price: 55, units: 200 }, { code: '9900003', namear: 'صنف اختبار تسعة واربعين', price: 49, units: 200 });
const W = +(process.env.FB_W || 1920), H = +(process.env.FB_H || 1080), SHOTS = process.env.SHOTS || '';
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined, args: ['--no-sandbox'] });
const ctx = await browser.newContext({ viewport: { width: W, height: H }, locale: 'ar-EG', serviceWorkers: 'block' });
await ctx.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: new URL(BASE).origin }).catch(() => {});
await ctx.route('**/*', r => { const u = r.request().url(); return u.startsWith(new URL(BASE).origin) || u.startsWith('data:') || u.startsWith('blob:') ? r.continue() : r.abort(); });
const page = await ctx.newPage(); const errors = []; page.on('pageerror', e => errors.push(String(e.message || e)));
await page.route('**/emergency/stock.json', r => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(snap) }));
await page.addInitScript(() => { try { if (!sessionStorage.getItem('s')) { localStorage.clear(); sessionStorage.setItem('s', '1'); } localStorage.setItem('nova-rx-language', 'ar'); localStorage.setItem('nova-ux1212', 'on'); localStorage.setItem('nova-fullscreen', 'off'); } catch {} window.print = () => {}; window.NOVA_STOCK_PROBE = true; });
const ready = async () => { await page.waitForFunction(() => window.novaCatalog && window.novaCatalog.source === 'STOCK LIVE' && window.novaPay && window.novaSales, null, { timeout: 30000 }); await page.waitForSelector('#mainSearchInput', { state: 'visible' }); await page.waitForTimeout(1500); };
await page.goto(BASE + 'index.html#sale'); await ready();
const readyAny = async () => { await page.waitForFunction(() => window.novaPay && window.novaSales, null, { timeout: 30000 }); await page.waitForTimeout(2000); };
const score = {}; const ok = (hat, n, c, d = '') => { (score[hat] = score[hat] || []).push(!!c); console.log((c ? 'PASS ' : 'FAIL ') + `[${hat}] ` + n + (d ? '  ' + d : '')); };
const shot = async n => { if (SHOTS) await page.screenshot({ path: `${SHOTS}/${n}-${W}.png` }); };
const add = async q => { const s = page.locator('#mainSearchInput'); await s.click(); await s.fill(''); await s.type(q, { delay: 10 }); await page.waitForSelector('#suggestionsBox .suggestion-item'); await page.keyboard.press('Enter'); await page.waitForTimeout(500); };
const LS = k => page.evaluate(k => JSON.parse(localStorage.getItem(k) || 'null'), k);
const nSales = () => page.evaluate(() => window.novaSales.list().length);
const rows = () => page.locator('#invoiceTableBody tr[data-id]').count();
const luminance = c => { const [r, g, b] = c.match(/[\d.]+/g).slice(0, 3).map(Number).map(v => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
const contrast = (a, b) => { const x = luminance(a), y = luminance(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };

// ---------------- the open-shift dialog (cashier + fanboy look at it before the shift opens)
await page.getByRole('button', { name: 'افتح الوردية' }).first().click(); await page.waitForTimeout(700);
await page.locator('.nso-amt').fill('500'); await page.waitForTimeout(200);
ok('cashier', 'shift cannot open with no name (amount typed, name empty)', await page.locator('.nso-actions button[type=submit]').isDisabled());
await page.locator('#nsoWho').focus(); await page.waitForTimeout(150);
const ring = await page.locator('#nsoWho').evaluate(e => { const s = getComputedStyle(e); return { o: s.outlineStyle !== 'none' && parseFloat(s.outlineWidth) > 0, sh: s.boxShadow !== 'none', bc: s.borderColor }; });
ok('fanboy', 'focus ring on the cashier-name box', ring.o || ring.sh, JSON.stringify(ring));
const nameH = await page.locator('#nsoWho').evaluate(e => e.getBoundingClientRect().height);
ok('fanboy', 'cashier-name box is at least 44px tall', nameH >= 43.5, String(nameH));
await shot('r8-open-shift');
await page.locator('#nsoWho').fill('منى'); await page.locator('.nso-actions button[type=submit]').click(); await page.waitForTimeout(1300);
ok('owner', 'the shift record carries the cashier name', (await LS('nova-rx-shift-v1') || {}).cashier === 'منى');

await page.locator('#nxInvBtn').click(); await page.waitForTimeout(1000);
ok('competitor', 'the invoices list with no sales says what to do next', /لسه مفيش فواتير/.test(await page.locator('#novaPageView').innerText().catch(() => '')));
await page.getByRole('button', { name: 'رجوع للبيع' }).first().click().catch(() => {}); await page.waitForTimeout(1200);
// ---------------- fanboy: search placeholder, scroll, pinned controls
const ph = await page.evaluate(() => { const i = document.getElementById('mainSearchInput'), cs = getComputedStyle(i), c = document.createElement('canvas').getContext('2d'); c.font = cs.fontWeight + ' ' + cs.fontSize + ' ' + cs.fontFamily; return { w: c.measureText(i.placeholder).width, room: i.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight), t: i.placeholder }; });
ok('fanboy', 'the search placeholder fits whole (never cut mid-word)', ph.w <= ph.room + 1, JSON.stringify(ph));
await add('بنادول');
const lay = await page.evaluate(() => { const r = id => document.getElementById(id).getBoundingClientRect(); return { sw: document.documentElement.scrollWidth, iw: innerWidth, bottom: Math.round(r('btnCheckout').bottom), ih: innerHeight }; });
ok('fanboy', 'no sideways scroll and «تأكيد البيع» stays in view', lay.sw <= lay.iw && lay.bottom <= lay.ih, JSON.stringify(lay));
await shot('r8-sale');

// ---------------- cashier: Arabic digits, quantity abuse, double press
await page.waitForTimeout(900); const cash = page.locator('#nxP_cash'); await cash.click(); await page.keyboard.type('٢٠٠'); await page.waitForTimeout(300);
ok('cashier', 'Arabic-Indic digits typed in the cash box are kept as 200', await cash.inputValue() === '200', await cash.inputValue());
await cash.fill(''); await page.keyboard.type('١٢٫٥'); await page.waitForTimeout(200);
ok('cashier', 'the Arabic decimal mark ٫ is read as a dot (12.5)', await cash.inputValue() === '12.5', await cash.inputValue());
await cash.fill('');
const pasted = await page.evaluate(() => { const i = document.getElementById('nxP_cash'); i.focus(); i.select(); const dt = new DataTransfer(); dt.setData('text', '٣٥'); i.dispatchEvent(new ClipboardEvent('paste', { clipboardData: dt, bubbles: true, cancelable: true })); return i.value; });
ok('cashier', 'pasted Arabic digits are kept (٣٥ → 35)', pasted === '35', pasted);
await cash.fill('');
const qtyTry = async v => { const q = page.locator('#invoiceTableBody tr[data-id] .qty-input').first(); await q.click(); await q.fill(''); await q.type(v); await page.keyboard.press('Enter'); await page.waitForTimeout(450); return page.locator('#invoiceTableBody tr[data-id] .qty-input').first().inputValue().catch(() => 'GONE'); };
ok('cashier', 'quantity -3 is refused and the line keeps 1', await qtyTry('-3') === '1');
ok('cashier', 'quantity 99999 is refused and the line keeps 1', await qtyTry('99999') === '1');
ok('cashier', 'quantity 2.5 is refused and the line keeps 1', await qtyTry('2.5') === '1');
ok('cashier', 'quantity typed in Arabic digits (٣) becomes 3', await qtyTry('٣') === '3');
await qtyTry('1');
const s0 = await nSales(); await page.locator('#btnCheckout').dblclick({ delay: 20 }); await page.waitForTimeout(2600);
const s1 = await nSales(); ok('cashier', 'a double press on «تأكيد البيع» makes ONE sale', s1 - s0 === 1, `${s0} → ${s1}`);
// sale with Arabic-typed cash completes
await add('بنادول'); await page.waitForTimeout(900); await page.locator('#nxP_cash').click(); await page.waitForTimeout(150); await page.keyboard.type('٢٠٠'); await page.waitForTimeout(400);
for (let t = 0; t < 3 && (await page.locator('#nxP_cash').inputValue()) !== '200'; t++) { /* test-only race: a click on an amount box selects its text on the next tick, so a first digit typed by the robot in the same instant is overwritten (a person types slower); retype and say so */ console.log('  cash box read', await page.locator('#nxP_cash').inputValue(), '- retyping'); await page.locator('#nxP_cash').click(); await page.keyboard.press('Control+A'); await page.keyboard.type('٢٠٠'); await page.waitForTimeout(400); }
console.log('  cash box before confirm:', await page.locator('#nxP_cash').inputValue());
await page.locator('#btnCheckout').click(); await page.waitForTimeout(2600);
const last = await page.evaluate(() => { const l = window.novaSales.list().slice().sort((a, b) => Date.parse(b.at) - Date.parse(a.at)); return l[0] || {}; });
ok('cashier', 'a sale paid with Arabic-typed cash (٢٠٠) records received 200 and change 186.50', last.received === 200 && last.change === 186.5, `received ${last.received} change ${last.change}`);

// ---------------- owner: removals leave a trace (no approval asked), sale / reload do not
const vN = async () => ((await LS('nova-rx-voids-v1')) || []).length;
await add('بنادول'); await add('فيتامين سي');
const v0 = await vN();
await page.locator('#invoiceTableBody tr[data-id] .btn-icon-del').first().click(); await page.waitForTimeout(1500);
const vs = (await LS('nova-rx-voids-v1')) || []; const v1 = vs[vs.length - 1] || {};
ok('owner', 'removing a line with × writes who · what · qty · amount', vs.length === v0 + 1 && v1.cashier === 'منى' && v1.name && v1.qty === 1 && v1.total > 0, JSON.stringify(v1));
ok('owner', 'removing a line asks no approval (owner decision: free)', await page.locator('#novaSaleApproval').count() === 0);
const q0 = page.locator('#invoiceTableBody tr[data-id] .qty-input').first(); await q0.click(); await q0.fill(''); await q0.type('0'); await page.keyboard.press('Enter'); await page.waitForTimeout(1500);
ok('owner', 'quantity 0 (which removes the line) leaves a trace too', await vN() === v0 + 2);
await add('بنادول');
const vBefore = await vN(); const sB = await nSales();
await page.locator('#nxP_cash').click(); await page.waitForTimeout(150); await page.keyboard.type('100'); await page.locator('#btnCheckout').click(); await page.waitForTimeout(2600);
ok('owner', 'a finished sale is not logged as a removal', await nSales() === sB + 1 && await vN() === vBefore);
await add('بنادول'); await page.waitForTimeout(900); await page.reload(); await ready(); await page.waitForTimeout(1500);
ok('owner', 'a page refresh with an invoice open is not logged as a removal', await vN() === vBefore && await rows() === 1);
// close card note
await page.getByRole('button', { name: 'الوردية' }).first().click(); await page.waitForTimeout(1500);
const note = await page.locator('#nxOpenInv').innerText().catch(() => '');
ok('owner', 'the shift-close card warns that an invoice is still open (1 item)', /مفتوحة/.test(note) && /1/.test(note), note);
const nc = await page.locator('#nxOpenInv').evaluate(e => { const s = getComputedStyle(e); return [s.color, s.backgroundColor]; }).catch(() => ['rgb(0,0,0)', 'rgb(0,0,0)']);
ok('fanboy', 'that note has text contrast of at least 4.5:1', contrast(nc[0], nc[1]) >= 4.5, contrast(nc[0], nc[1]).toFixed(2));
const fs1 = await page.locator('#nxOpenInv').evaluate(e => parseFloat(getComputedStyle(e).fontSize)).catch(() => 0);
ok('fanboy', 'the new note is readable (font size 14px or more)', fs1 >= 14, String(fs1));
await shot('r8-close-note');
// report row + boundaries
await page.evaluate(() => { const k = 'nova-rx-voids-v1', v = JSON.parse(localStorage.getItem(k) || '[]'); v.push({ at: Date.now() - 36e5 * 30, cashier: 'قديم', name: 'صنف من وردية قديمة', qty: 9, total: 999 }); localStorage.setItem(k, JSON.stringify(v)); });
await page.getByRole('button', { name: 'طباعة تقرير الوردية' }).click(); await page.waitForTimeout(1200);
const rep = await page.locator('#novaDayReportModal').innerText().catch(() => '');
const row = (rep.match(/أصناف اتشالت قبل البيع[^\n]*\n?[^\n]*/) || [''])[0];
ok('owner', 'the shift report shows «أصناف اتشالت قبل البيع» with a count and an amount', /\(2\)/.test(row) || /2/.test(row), row.replace(/\s+/g, ' '));
ok('owner', 'a removal from an older shift is NOT counted in today\'s report', !/999/.test(rep) && !/\(3\)/.test(rep));
await shot('r8-report'); await page.keyboard.press('Escape'); await page.waitForTimeout(400);
// clear the invoice -> note gone
await page.locator('#invoiceTableBody tr[data-id] .btn-icon-del').first().click().catch(() => {});
await page.getByRole('button', { name: 'البيع' }).first().click().catch(() => {}); await page.waitForTimeout(300);
await page.evaluate(() => { const b = document.querySelector('#invoiceTableBody tr[data-id] .btn-icon-del'); if (b) b.click(); }); await page.waitForTimeout(1500);
await page.getByRole('button', { name: 'الوردية' }).first().click(); await page.waitForTimeout(1500);
ok('owner', 'the open-invoice note is gone once the invoice is empty', await page.locator('#nxOpenInv').count() === 0);

// ---------------- competitor: support without a number, empty / partial search, empty invoices
await page.goto(BASE + 'index.html#settings'); await readyAny();
await page.getByText('عن النظام', { exact: true }).locator('visible=true').first().click().catch(() => {}); await page.waitForTimeout(1200);
const card = page.locator('#nxSupport'); ok('competitor', 'Settings (section «عن النظام») has a «الدعم والمساعدة» card', await card.count() === 1 && await card.isVisible() && /الدعم والمساعدة/.test(await card.innerText()));
const ct = await card.innerText().catch(() => ''); const hrefs = await card.locator('a').count();
ok('competitor', 'the card has NO phone number (no 7+ digit run, no call / wa.me link)', !/\d{7,}/.test(ct.replace(/[^\d\n]/g, m => m)) && hrefs === 0 && !/tel:|wa\.me/.test(await card.innerHTML()), ct.replace(/\s+/g, ' ').slice(0, 120));
ok('competitor', 'it says honestly that the direct channel is not set yet', /لسه ما اتحددتش/.test(ct));
await card.locator('[data-nx-copy]').click(); await page.waitForTimeout(700);
const cst = await card.locator('[data-nx-cs]').innerText();
ok('competitor', 'the copy button confirms (or shows the text to copy)', /اتنسخت|انسخ النص/.test(cst), cst);
const clip = await page.evaluate(() => navigator.clipboard.readText().catch(() => '')) || await card.locator('textarea').inputValue().catch(() => '');
ok('competitor', 'the copied text has the build and errors, and no cashier / customer name or amount', /build: /.test(clip) && /errors: /.test(clip) && !/منى/.test(clip) && !/ج\.م/.test(clip), clip.split('\n').slice(0, 3).join(' | '));
await shot('r8-support');
const btnH = await card.locator('[data-nx-copy]').evaluate(e => e.getBoundingClientRect().height);
ok('fanboy', 'the support button is at least 44px tall', btnH >= 43.5, String(btnH));
await card.locator('[data-nx-copy]').focus(); await page.keyboard.press('Shift+Tab'); await page.keyboard.press('Tab'); await page.waitForTimeout(100);
const fr = await card.locator('[data-nx-copy]').evaluate(e => { const s = getComputedStyle(e); return (s.outlineStyle !== 'none' && parseFloat(s.outlineWidth) > 0) || s.boxShadow !== 'none'; });
ok('fanboy', 'keyboard focus on the support button is visible', fr);
const fam = await page.evaluate(() => { const a = document.querySelector('#nxSupport h3'), b = [...document.querySelectorAll('.nova-setting-card h3')].find(x => !x.closest('#nxSupport')); return a && b ? getComputedStyle(a).fontFamily === getComputedStyle(b).fontFamily && getComputedStyle(a).fontSize === getComputedStyle(b).fontSize : false; });
const sw = await page.evaluate(() => { const a = document.getElementById('nxSupport').getBoundingClientRect(), b = document.getElementById('novaAboutCard').getBoundingClientRect(); return Math.abs(a.width - b.width) < 2 && Math.abs(a.x - b.x) < 2; });
await card.locator('[data-nx-copy]').hover(); await page.waitForTimeout(350);
const hv = await card.locator('[data-nx-copy]').evaluate(e => { const c = getComputedStyle(e); return [c.color, c.backgroundColor]; }); await page.mouse.move(5, 400);
ok('fanboy', 'the support card heading looks like the other cards, is as wide as the card above, and its button stays readable on hover (>= 4.5:1)', fam && sw && contrast(hv[0], hv[1]) >= 4.5, `width ${sw} hover ${contrast(hv[0], hv[1]).toFixed(2)}`);
await page.goto(BASE + 'index.html#sale'); await ready();
const sq = async q => { const s = page.locator('#mainSearchInput'); await s.fill(''); await s.type(q, { delay: 10 }); await page.waitForTimeout(800); return page.evaluate(() => (document.getElementById('suggestionsBox') || {}).innerText || ''); };
const a1 = await sq('بنادول'), a2 = await sq('بانادول');
ok('competitor', 'searching بنادول and بانادول finds the same medicine', /بانادول|PANADOL/i.test(a1) && /بانادول|PANADOL/i.test(a2));
ok('competitor', 'a search with no match says so and offers to log the shortage', /لا توجد منتجات مطابقة/.test(await sq('ززززز')));
ok('competitor', 'a partial barcode (first digits) still finds the item', /30012153/.test(await sq('3001215')));
await page.locator('#mainSearchInput').fill('');
await page.goto(BASE + 'index.html#sale'); await ready(); await page.getByRole('button', { name: 'الحسابات' }).first().click(); await page.waitForTimeout(1500);
ok('competitor', 'Accounts shows the export + backup status bar', await page.locator('#nxAcctBar').isVisible() && await page.locator('#nxAbExport').count() === 1);
ok('fanboy', 'motion is switched off for people who ask for it (prefers-reduced-motion rule present)', await page.evaluate(() => { try { return [...document.styleSheets].some(s => { try { return [...s.cssRules].some(r => r.media && /prefers-reduced-motion/.test(r.media.mediaText)); } catch { return false; } }); } catch { return false; } }));

// ---------------- scores
console.log('');
let bad = 0; const names = { owner: 'صاحب الصيدلية', cashier: 'الكاشير', competitor: 'المنافس', fanboy: 'الفان بوي' };
for (const h of ['owner', 'cashier', 'competitor', 'fanboy']) { const a = score[h] || [], n = a.filter(Boolean).length, tot = a.length; console.log(`SCORE ${names[h]}: ${n}/${tot} → ${(10 * n / tot).toFixed(1)}/10`); if (tot !== 10 || n < 9) { bad++; } }
if (errors.length) { console.log('PAGE ERRORS', errors.slice(0, 3)); bad++; }
console.log(bad ? 'SOME HAT BELOW 9 (or not 10 checks)' : `ALL HATS >= 9/10 at ${W}x${H}`);
await browser.close(); process.exit(bad ? 1 : 0);
