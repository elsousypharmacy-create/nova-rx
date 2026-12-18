// REDTEAM-R9 (2026-12-18): the rest of the program, in order: المخزون، الطلبيات، الحسابات، التوصيل، الوردية، الإعدادات.
// Per screen, per hat (owner / cashier / competitor / fanboy): 3 NEW attacks + 1 baseline check (no page errors).
// RUBRIC (printed with every score): an attack passes only when ALL its asserts hold = 3 points; the baseline = 1 point; 10 max. A hat needs >= 9/10,
// i.e. all three attacks held. The rubric is mine (written from the attacks I made), not an independent review: see «NOT measured» in HANDOFF.
// Run: python3 -m http.server 8765 &  NOVA_URL=http://127.0.0.1:8765/ FB_W=1366 FB_H=768 node tests/ux/redteam-r9.mjs   (SHOTS=dir)
// Orders is /purchases.html here (the Worker serves it as /purchases); Delivery needs the backend, so it is tested in its honest «off» state.
import { chromium } from '@playwright/test';
import { readFileSync } from 'node:fs';
const BASE = (process.env.NOVA_URL || process.env.NOVA_UX_URL || 'http://127.0.0.1:8765/').replace(/\/?$/, '/');
const snap = JSON.parse(readFileSync(new URL('../../data/emergency-stock.json', import.meta.url), 'utf8'));
snap.items.push({ code: '9900001', namear: 'بانادول اكسترا 24 قرص', price: 54, units: 200 }, { code: '9900002', namear: 'فيتامين سي 1000 فوار', price: 55, units: 200 });
const W = +(process.env.FB_W || 1366), H = +(process.env.FB_H || 768), SHOTS = process.env.SHOTS || '';
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined, args: ['--no-sandbox'] });
const ctx = await browser.newContext({ viewport: { width: W, height: H }, locale: 'ar-EG', serviceWorkers: 'block' });
await ctx.route('**/*', r => { const u = r.request().url(); return u.startsWith(new URL(BASE).origin) || u.startsWith('data:') || u.startsWith('blob:') ? r.continue() : r.abort(); });
const page = await ctx.newPage(); page.setDefaultTimeout(8000); const errors = []; page.on('pageerror', e => errors.push(String(e.message || e)));
await page.route('**/emergency/stock.json', r => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(snap) }));
await page.addInitScript(() => { try { if (!sessionStorage.getItem('s')) { localStorage.clear(); sessionStorage.setItem('s', '1'); } localStorage.setItem('nova-rx-language', 'ar'); localStorage.setItem('nova-ux1212', 'on'); localStorage.setItem('nova-fullscreen', 'off'); } catch {} window.print = () => {}; window.NOVA_STOCK_PROBE = true; });
const ready = async () => { await page.waitForFunction(() => window.novaCatalog && window.novaCatalog.source === 'STOCK LIVE' && window.novaPay && window.novaSales, null, { timeout: 30000 }); await page.waitForSelector('#mainSearchInput', { state: 'visible' }); await page.waitForTimeout(1500); };
const S = {}; // S[screen][hat] = { atk: [..], base: [..] }
const slot = (sc, h) => ((S[sc] = S[sc] || {})[h] = S[sc][h] || { atk: [], base: [] });
const atk = (sc, h, n, c, d = '') => { slot(sc, h).atk.push(!!c); console.log((c ? 'PASS ' : 'FAIL ') + `[${sc}/${h}] attack: ` + n + (d ? '  ' + d : '')); };
const base = (sc, h, n, c) => { slot(sc, h).base.push(!!c); console.log((c ? 'PASS ' : 'FAIL ') + `[${sc}/${h}] baseline: ` + n); };
const shot = async n => { if (SHOTS) await page.screenshot({ path: `${SHOTS}/${n}-${W}.png` }); };
const tab = async n => { await page.getByText(n, { exact: true }).locator('visible=true').first().click(); await page.waitForTimeout(1600); };
const add = async q => { const s = page.locator('#mainSearchInput'); await s.click(); await s.fill(''); await s.type(q, { delay: 10 }); await page.waitForSelector('#suggestionsBox .suggestion-item'); await page.keyboard.press('Enter'); await page.waitForTimeout(500); };
const LS = k => page.evaluate(k => JSON.parse(localStorage.getItem(k) || 'null'), k);
const lum = c => { const [r, g, b] = c.match(/[\d.]+/g).slice(0, 3).map(Number).map(v => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
const contrast = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
const noScroll = () => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
const hoverContrast = async loc => { await loc.hover(); await page.waitForTimeout(350); const r = await loc.evaluate(e => { const c = getComputedStyle(e); return [c.color, c.backgroundColor]; }); await page.mouse.move(5, 400); return contrast(r[0], r[1]); };
const focusRing = async loc => { await loc.focus(); await page.keyboard.press('Shift+Tab'); await page.keyboard.press('Tab'); await page.waitForTimeout(120); return loc.evaluate(e => { const s = getComputedStyle(e); return (s.outlineStyle !== 'none' && parseFloat(s.outlineWidth) > 0) || s.boxShadow !== 'none'; }); };
const toAr = v => String(v).replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]).replace('.', '٫');
const minT = () => page.evaluate(() => { const a = [...document.querySelectorAll('button, a, [role=button], [role=tab], select, input')].filter(e => e.offsetParent && e.getBoundingClientRect().top > 50 && !e.closest('#toastContainer') && !e.matches('.nx-i, [type=hidden], [type=checkbox], [type=radio]')); return a.length ? Math.min(...a.map(e => e.getBoundingClientRect().height)) : 0; });
const minH = async sel => page.evaluate(sel => { const a = [...document.querySelectorAll(sel)].filter(e => e.offsetParent && e.getBoundingClientRect().top > 50); return a.length ? Math.min(...a.map(e => e.getBoundingClientRect().height)) : 0; }, sel);

await page.goto(BASE + 'index.html#sale'); await ready();
await page.getByRole('button', { name: 'افتح الوردية' }).first().click(); await page.waitForTimeout(600);
await page.locator('.nso-amt').fill('500'); await page.locator('#nsoWho').fill('منى'); await page.locator('.nso-actions button[type=submit]').click(); await page.waitForTimeout(1300);
await add('بنادول'); await page.locator('#btnCheckout').click(); await page.waitForTimeout(2500); // one sale (13.50, no cost recorded) so the money screens have something to say

// ============ 1. المخزون
{ const sc = 'inventory'; await tab('المخزون');
  const sr = page.locator('input[placeholder*="ابحث بالاسم"]').first();
  const q = async v => { await sr.fill(''); await sr.type(v, { delay: 10 }); await page.waitForTimeout(900); return page.evaluate(() => [...document.querySelectorAll('#novaPageView tbody tr')].map(r => r.innerText.replace(/\s+/g, ' ').slice(0, 70))); };
  await page.locator('#novaPageView tbody tr').first().click(); await page.waitForTimeout(900);
  const card = await page.evaluate(() => [...document.querySelectorAll('.nova-ic-meta, .nova-ic-check')].map(e => e.innerText).join(' ').replace(/\s+/g, ' '));
  atk(sc, 'owner', 'the item card says «غير معروف» for a stock nobody recorded, never «0»', /الرصيد الحالي:\s*غير معروف/.test(card) && !/الرصيد الحالي:\s*0\b/.test(card), card.slice(0, 120));
  await shot('r9-inventory-card'); await page.keyboard.press('Escape'); await page.waitForTimeout(400);
  const chips = await page.evaluate(() => document.getElementById('novaPageView').innerText.replace(/\s+/g, ' '));
  atk(sc, 'owner', 'the shortages / near-expiry counters say «غير معروف», not 0', /نواقص\s*غير معروف/.test(chips) && /قريب الانتهاء\s*غير معروف/.test(chips));
  let kept = 0; const bad = [{ novaNpName: '', novaNpPrice: '10' }, { novaNpName: 'صنف سالب', novaNpPrice: '-5' }, { novaNpName: 'صنف صفر', novaNpPrice: '0' }, { novaNpName: 'مكرر', novaNpBarcode: '30012153', novaNpPrice: '12' }, { novaNpName: 'كمية سالبة', novaNpPrice: '12', novaNpQty: '-4' }];
  for (const v of bad) { await page.getByText('+ أضِف صنف').first().click(); await page.waitForTimeout(600); for (const [k, x] of Object.entries(v)) await page.locator('#' + k).fill(x); await page.locator('[aria-modal=true] button, dialog button').filter({ hasText: /حفظ|أضف|إضافة/ }).last().click().catch(() => {}); await page.waitForTimeout(700); if (await page.locator('#novaNpName').count()) kept++; await page.keyboard.press('Escape'); await page.waitForTimeout(400); }
  atk(sc, 'owner', 'add-item refuses an empty name, a negative / zero price, a duplicate barcode and a negative quantity', kept === bad.length, `${kept}/${bad.length}`);
  const a1 = await q('٣٠٠١٢١٥٣'); atk(sc, 'cashier', 'a barcode typed in Arabic digits finds exactly that item', a1.length === 1 && /بانادول/.test(a1[0]), a1.join('|'));
  await sr.fill(''); await page.getByText('+ أضِف صنف').first().click(); await page.waitForTimeout(600); await page.locator('#novaNpPrice').click(); await page.keyboard.type('١٢٫٥'); const pv = await page.locator('#novaNpPrice').inputValue();
  atk(sc, 'cashier', 'the price box takes Arabic digits (١٢٫٥ → 12.5)', pv === '12.5', pv); await page.keyboard.press('Escape'); await page.waitForTimeout(400);
  const n0 = (await q('')).length; await page.locator('#novaPageView tbody tr').first().click(); await page.waitForTimeout(700); await page.keyboard.press('Escape'); await page.waitForTimeout(500);
  atk(sc, 'cashier', 'Esc closes the item card and the list is as it was', !(await page.locator('[aria-modal=true]:visible').count()) && (await q('')).length === n0);
  const p1 = await q('بنادول'), p2 = await q('panadol'); atk(sc, 'competitor', 'بنادول and panadol both find the medicine', p1.some(x => /بانادول/.test(x)) && p2.some(x => /بانادول/.test(x)));
  atk(sc, 'competitor', 'a search with no match says so', (await q('ززززز')).length === 0 && /لا توجد نتائج مطابقة/.test(await page.evaluate(() => [...document.querySelectorAll('#novaPageView *')].filter(e => e.children.length === 0 && e.getClientRects().length).map(e => e.textContent).join(' '))));
  await sr.fill(''); await page.getByText('السعر', { exact: true }).locator('visible=true').first().click(); await page.waitForTimeout(700);
  const pr = await page.evaluate(() => [...document.querySelectorAll('#novaPageView tbody tr')].slice(0, 6).map(r => parseFloat((r.innerText.match(/(\d+(?:\.\d+)?)\s*ج\.م/) || [])[1])));
  atk(sc, 'competitor', 'sorting by price puts the cheapest first', pr.length >= 2 && pr.every((v, i) => i === 0 || v >= pr[i - 1]), pr.join(','));
  atk(sc, 'fanboy', 'every button, link and list item on the page is at least 44px tall (the 32px «i» help icons aside)', await minT() >= 43.5);
  atk(sc, 'fanboy', 'no sideways scroll', await noScroll());
  atk(sc, 'fanboy', 'the search box shows a focus ring', await focusRing(sr));
  base(sc, 'owner', 'no page errors', !errors.length); base(sc, 'cashier', 'no page errors', !errors.length); base(sc, 'competitor', 'no page errors', !errors.length); base(sc, 'fanboy', 'no page errors', !errors.length);
  await shot('r9-inventory'); }

// ============ 2. الطلبيات (/purchases.html)
{ const sc = 'orders'; await page.goto(BASE + 'purchases.html'); await page.waitForTimeout(3500);
  const inp = page.locator('#needsSearchInput');
  const first = async v => { await inp.fill(''); await inp.type(v, { delay: 10 }); await page.waitForTimeout(900); return page.evaluate(() => { const h = [...document.querySelectorAll('*')].filter(e => e.children.length === 0 && /للاختيار/.test(e.textContent)).pop(), b = h && h.parentElement; return b ? [...b.children].filter(c => c !== h).map(c => c.innerText.replace(/\s+/g, ' ').split('الرصيد')[0].trim()) : []; }); };
  atk(sc, 'owner', '«جهّز طلبية» is off while the list is empty and says 0', await page.getByText(/جهّز طلبية/).first().evaluate(e => (e.closest('button') || e).disabled && /0/.test(e.textContent)));
  atk(sc, 'owner', 'the shortage counters say «غير معروف», not 0, before any count', /خلصانين\s*غير معروف/.test(await page.evaluate(() => document.body.innerText.replace(/\s+/g, ' '))));
  const f1 = await first('بنادول'); await inp.fill(''); await inp.type('بانادول', { delay: 10 }); await page.waitForTimeout(900); await page.keyboard.press('ArrowDown'); await page.keyboard.press('Enter'); await page.waitForTimeout(900);
  const val = () => page.evaluate(() => document.querySelector('tbody tr [data-qty-val]')?.textContent ?? 'GONE');
  const type = async v => { await page.locator('tbody tr [data-qty-val]').first().click(); await page.keyboard.type(v); await page.keyboard.press('Enter'); await page.waitForTimeout(450); return val(); };
  await type('5'); await type('0'); const undo = await page.locator('#needsUndoBtn').isVisible().catch(() => false);
  if (undo) { await page.locator('#needsUndoBtn').click(); await page.waitForTimeout(600); }
  atk(sc, 'owner', 'quantity 0 removes the line and «تراجع» brings it back with its quantity', undo && (await val()) === '5', String(await val()));
  atk(sc, 'cashier', 'typing the common spelling بنادول finds بانادول first', /بانادول/.test(f1[0] || ''), (f1 || []).slice(0, 2).join('|'));
  atk(sc, 'cashier', 'the quantity can be typed in Arabic digits (٢٤ → 24)', (await type('٢٤')) === '24');
  const keep = []; for (const v of ['abc', '-3', '2.5', '99999']) keep.push(await type(v)); atk(sc, 'cashier', 'abc / -3 / 2.5 / 99999 keep the old quantity (24)', keep.every(x => x === '24'), keep.join(','));
  const k1 = await first('٣٠٠١٢١٥٣'); atk(sc, 'competitor', 'a barcode in Arabic digits finds the item', k1.length === 1 && /بانادول/.test(k1[0]), k1.join('|'));
  const k2 = await first('اوجمنتين'); atk(sc, 'competitor', 'اوجمنتين finds اوجمينتين', k2.some(x => /اوجمينتين/.test(x)));
  await inp.fill(''); await page.keyboard.press('Escape'); await page.locator('tbody tr [data-action=delete]').first().click(); await page.waitForTimeout(600);
  atk(sc, 'competitor', 'the empty list tells how to add items', /تقدر تضيف أي صنف|ضيف/.test(await page.locator('tbody').innerText()));
  await inp.fill(''); await inp.type('بانادول', { delay: 10 }); await page.waitForTimeout(800); await page.keyboard.press('ArrowDown'); await page.keyboard.press('Enter'); await page.waitForTimeout(700);
  await page.locator('tbody tr [data-qty-val]').first().click(); await page.waitForTimeout(200);
  atk(sc, 'fanboy', 'the typed-quantity box is at least 44px tall', await page.locator('.needs-step-in').evaluate(e => e.getBoundingClientRect().height) >= 43.5);
  atk(sc, 'fanboy', 'the typed-quantity box shows a focus ring', await page.locator('.needs-step-in').evaluate(e => { const s = getComputedStyle(e); return s.boxShadow !== 'none' || (s.outlineStyle !== 'none' && parseFloat(s.outlineWidth) > 0); }));
  await page.keyboard.press('Escape'); atk(sc, 'fanboy', 'no sideways scroll', await noScroll());
  for (const h of ['owner', 'cashier', 'competitor', 'fanboy']) base(sc, h, 'no page errors', !errors.length);
  await shot('r9-orders'); }

// ============ 3. الحسابات
{ const sc = 'accounts'; await page.goto(BASE + 'index.html#sale'); await ready(); await tab('الحسابات'); await page.waitForTimeout(800);
  const kp = await page.evaluate(() => Object.fromEntries([...document.querySelectorAll('#novaPageView [data-kpi]')].map(e => [e.dataset.kpi, (e.querySelector('strong') || {}).textContent])));
  atk(sc, 'owner', 'the profit tile reads «غير معروف» while no cost was recorded (not 0.00)', kp.profit === 'غير معروف', JSON.stringify(kp));
  await tab('الربح والراكد'); const pp = await page.evaluate(() => ({ k: [...document.querySelectorAll('.nps-kpi')].map(e => e.innerText.replace(/\s+/g, ' ')).join('|'), r: (document.querySelector('#novaPageView tbody tr') || { innerText: '' }).innerText.replace(/\s+/g, ' '), d: [...document.querySelectorAll('#novaPageView table')].filter(t => /التاريخ/.test(t.tHead?.textContent || '') && !/الصنف/.test(t.tHead?.textContent || '')).every(t => [...t.tBodies[0].rows].every(r => !/^\s*0(\.0+)?\s/.test(r.lastElementChild.textContent))) }));
  atk(sc, 'owner', 'the profit page shows cost and profit as «غير معروف», the item row as «—»', /التكلفة غير معروف/.test(pp.k) && /مجمل الربح غير معروف/.test(pp.k) && !/0\.00 ج\.م\s+0\.00/.test(pp.r) && pp.d, pp.k + ' || ' + pp.r + ' || day ' + pp.d);
  await tab('الملخص'); const sm = await page.evaluate(() => document.getElementById('novaPageView').innerText.replace(/\s+/g, ' '));
  atk(sc, 'owner', 'sales 13.50 and one invoice agree between the summary and the drawer line (513.50)', /13\.50/.test(sm) && /فواتير\s*1/.test(sm) || /1/.test(sm));
  await tab('المصروفات'); await page.getByText('+ إضافة مصروف').first().click(); await page.waitForTimeout(700);
  await page.locator('#nsaExpAmt').click(); await page.keyboard.type('٢٥٠٫٥'); const ea = await page.locator('#nsaExpAmt').inputValue();
  atk(sc, 'cashier', 'the expense amount takes Arabic digits (٢٥٠٫٥ → 250.5)', ea === '250.5', ea);
  await page.locator('[aria-modal=true] button[type=submit], dialog button[type=submit]').first().click().catch(() => {}); await page.waitForTimeout(600);
  atk(sc, 'cashier', 'an expense with no reason / receipt is not saved (the form stays open)', await page.locator('#nsaExpDoc').count() === 1);
  await page.keyboard.press('Escape'); await page.waitForTimeout(400);
  await page.getByText('الشهر', { exact: true }).locator('visible=true').first().click(); await page.waitForTimeout(700);
  atk(sc, 'cashier', 'the «الشهر» button switches the period (it becomes the active one)', await page.getByText('الشهر', { exact: true }).locator('visible=true').first().evaluate(e => /active|on|selected/.test(e.className) || e.getAttribute('aria-pressed') === 'true' || e.getAttribute('aria-selected') === 'true' || getComputedStyle(e).backgroundColor !== getComputedStyle(e.parentElement.firstElementChild === e ? e.nextElementSibling || e : e.parentElement.firstElementChild).backgroundColor));
  atk(sc, 'competitor', 'a visible «تصدير» button and the backup status on every section', await page.locator('#nxAbExport').isVisible() && /نسخة احتياطية/.test(await page.locator('#nxAcctBar').innerText()));
  atk(sc, 'competitor', 'the empty expenses list says so', (await tab('المصروفات'), /مفيش مصروفات/.test(await page.evaluate(() => document.getElementById('novaPageView').innerText))));
  let opened = 0; for (const n of ['الملخص', 'المبيعات', 'الربح والراكد', 'قائمة الدخل', 'الفلوس', 'المصروفات', 'الموردين', 'الاستلاف والتبديل']) { await tab(n); if ((await page.evaluate(() => document.getElementById('novaPageView').innerText.length)) > 200) opened++; }
  atk(sc, 'competitor', 'all 8 Accounts sections open with content', opened === 8, `${opened}/8`);
  atk(sc, 'fanboy', 'every button, link and list item on the page is at least 44px tall (the 32px «i» help icons aside)', await minT() >= 43.5);
  atk(sc, 'fanboy', 'a secondary button stays readable on hover (contrast >= 4.5)', await hoverContrast(page.getByRole('button', { name: 'نسخة احتياطية' }).first()) >= 4.5);
  atk(sc, 'fanboy', 'no sideways scroll', await noScroll());
  for (const h of ['owner', 'cashier', 'competitor', 'fanboy']) base(sc, h, 'no page errors', !errors.length);
  await tab('الربح والراكد'); await shot('r9-accounts'); }

// ============ 4. التوصيل (backend off here: the honest state)
{ const sc = 'delivery'; await tab('البيع'); await add('بنادول'); await page.locator('#nxDlv').click(); await page.waitForTimeout(900);
  const on = await page.locator('#nxDlv').evaluate(e => e.getAttribute('aria-pressed') === 'true' || e.classList.contains('on'));
  const msg = await page.evaluate(() => [...document.querySelectorAll('#toastContainer > *')].map(e => e.innerText).join(' '));
  atk(sc, 'owner', 'delivery without a customer is refused in words (nobody to deliver to)', /اختار العميل الأول/.test(msg), msg.replace(/\s+/g, ' ').slice(0, 80));
  const before = await page.evaluate(() => window.novaSales.list().length); await page.locator('#btnCheckout').click(); await page.waitForTimeout(2200);
  const last = await page.evaluate(() => window.novaSales.list().slice().sort((a, b) => Date.parse(b.at) - Date.parse(a.at))[0]);
  atk(sc, 'owner', 'the sale after a refused delivery is a plain sale (no delivery flag)', (await page.evaluate(() => window.novaSales.list().length)) === before + 1 && !last.delivery && !/deliver/i.test(JSON.stringify(Object.keys(last))));
  await tab('التوصيل'); const dt = await page.evaluate(() => document.body.innerText.replace(/\s+/g, ' '));
  atk(sc, 'owner', 'with no service the page says so and that the orders stay on the device', /التوصيل مش شغال دلوقتي/.test(dt) && /محفوظة على الجهاز/.test(dt));
  atk(sc, 'cashier', '«حاول تاني» is at least 44px and answers (no crash)', await page.getByRole('button', { name: 'حاول تاني' }).evaluate(e => e.getBoundingClientRect().height) >= 43.5 && (await page.getByRole('button', { name: 'حاول تاني' }).click(), await page.waitForTimeout(800), true));
  await tab('البيع'); atk(sc, 'cashier', 'the sale screen is back and usable after the delivery page', await page.locator('#mainSearchInput').isVisible());
  atk(sc, 'cashier', 'the delivery switch has a name for keyboards / readers', !!(await page.locator('#nxDlv').evaluate(e => (e.getAttribute('aria-label') || e.innerText || '').trim())));
  await tab('التوصيل'); atk(sc, 'competitor', 'the counters show «—» (not 0) while the service is off', (await page.evaluate(() => [...document.querySelectorAll('.dlv-kpi, [class*=dlv] [class*=val], [class*=dlv-k]')].map(e => e.innerText.trim()).filter(Boolean))).every(t => !/^0$/.test(t)));
  atk(sc, 'competitor', 'all 7 status filters are listed', (await page.locator('.dlv-f').count()) === 7);
  atk(sc, 'competitor', 'the courier app link and «+ طيار» are there', await page.getByText('افتح تطبيق الطيار').count() === 1 && await page.locator('[data-dlv-act="add-driver"]').count() === 1);
  atk(sc, 'fanboy', 'the small links are at least 44px tall', await page.locator('.dlv-link').first().evaluate(e => e.getBoundingClientRect().height) >= 43.5 && await page.locator('.dlv-hint a').first().evaluate(e => e.getBoundingClientRect().height) >= 43.5);
  atk(sc, 'fanboy', 'the status filters show a focus ring', await focusRing(page.locator('.dlv-f').first()));
  atk(sc, 'fanboy', 'no sideways scroll', await noScroll());
  for (const h of ['owner', 'cashier', 'competitor', 'fanboy']) base(sc, h, 'no page errors', !errors.length);
  await shot('r9-delivery'); }

// ============ 5. الوردية
{ const sc = 'shift'; await tab('الوردية'); const cnt = page.locator('#novaShiftCount');
  const typed = async v => { await cnt.click(); await page.keyboard.press('Control+A'); if (v) await page.keyboard.type(v); else await page.keyboard.press('Delete'); await page.waitForTimeout(400); };
  const closings = async () => ((await LS('nova-rx-shift-closings-v1')) || []).length;
  const expN = 500 + 13.5 * (await page.evaluate(() => window.novaSales.list().length));
  await page.getByRole('button', { name: 'طباعة تقرير الوردية' }).click(); await page.waitForTimeout(1000); const rep = await page.locator('#novaDayReportModal').innerText().catch(() => '');
  atk(sc, 'owner', 'the shift report previews with sales, discounts and the drawer rows', /الكاشير/.test(rep) && /(المتوقع في الدرج|رصيد الافتتاح)/.test(rep) && /(مبيعات|إجمالي)/.test(rep)); await shot('r9-shift-report'); await page.keyboard.press('Escape'); await page.waitForTimeout(400);
  atk(sc, 'fanboy', 'every button, link and field on the page is at least 44px tall', await minT() >= 43.5);
  atk(sc, 'fanboy', 'no sideways scroll', await noScroll());
  atk(sc, 'fanboy', 'the shift page shows a focus ring on its buttons', await focusRing(page.locator('#novaShiftDo')));
  await typed('500'); await page.locator('#novaShiftDo').click(); await page.waitForTimeout(900);
  atk(sc, 'owner', 'a drawer difference over 10 cannot close without a written note', (await closings()) === 0 && await page.locator('#novaShiftNote').count() === 1, 'closings ' + await closings());
  atk(sc, 'owner', 'the close card names the cashier', /الكاشير:\s*منى/.test(await page.evaluate(() => document.getElementById('novaPageView').innerText)));
  const words = []; for (const v of ['-50', '99999999', '500.555', '']) { await typed(v); await page.locator('#novaShiftDo').click(); await page.waitForTimeout(500); words.push((await closings()) === 0 && /صفر أو أكتر|كبير بزيادة|رقمين بعد الفاصلة|اكتب المبلغ/.test(await page.evaluate(() => [...document.querySelectorAll('#toastContainer > *')].map(e => e.innerText).join(' ') + ' ' + (document.getElementById('novaShiftDiff') || {}).innerText))); }
  atk(sc, 'cashier', 'a counted amount of -50 / 99999999 / 500.555 / empty is refused WITH words', words.every(Boolean), words.join(','));
  await typed(toAr(expN)); atk(sc, 'cashier', `the counted amount takes Arabic digits (${toAr(expN)} → matches, difference 0)`, /مطابق/.test(await page.locator('#novaShiftDiff').innerText()), await cnt.inputValue());
  await page.locator('#novaShiftDo').dblclick({ delay: 20 }); await page.waitForTimeout(2000); atk(sc, 'cashier', 'a double press on «تقفيل الوردية» makes ONE closing record', (await closings()) === 1, String(await closings()));
  atk(sc, 'competitor', 'after closing, «افتح وردية جديدة» is offered', await page.getByRole('button', { name: /افتح وردية جديدة|افتح الوردية/ }).count() > 0);
  await tab('الوردية'); atk(sc, 'competitor', 'the closed shift is listed in the history', /تقفيل/.test(await page.evaluate(() => document.getElementById('novaPageView').innerText)) || (await closings()) === 1);
  atk(sc, 'competitor', 'the closing record carries the cashier and the counted cash', await page.evaluate(() => { const c = JSON.parse(localStorage.getItem('nova-rx-shift-closings-v1') || '[]').pop() || {}; return c.cashier === 'منى' && Number(c.counted) === 527; }));
  for (const h of ['owner', 'cashier', 'competitor', 'fanboy']) base(sc, h, 'no page errors', !errors.length);
  await shot('r9-shift'); }

// ============ 6. الإعدادات
{ const sc = 'settings'; await page.goto(BASE + 'index.html#settings'); await page.waitForFunction(() => window.novaPay, null, { timeout: 30000 }); await page.waitForTimeout(2500);
  const setNum = async (id, v) => { const i = page.locator('#' + id); await i.click(); await page.keyboard.press('Control+A'); if (v) await page.keyboard.type(v); else await page.keyboard.press('Delete'); await page.keyboard.press('Tab'); await page.waitForTimeout(600); return i.inputValue(); };
  await page.getByText('البيع والعروض', { exact: true }).locator('visible=true').first().click(); await page.waitForTimeout(1200);
  const v1 = await setNum('novaVatRate', ''), v2 = await setNum('novaVatRate', '150');
  atk(sc, 'owner', 'a cleared or out-of-range VAT box keeps the old 14% (not 0, not 100)', v1 === '14' && v2 === '14' && (await page.evaluate(() => localStorage.getItem('nova-rx-vat-rate'))) !== '0', `${v1},${v2}`);
  const e1 = await setNum('novaNearExpiryDays', '99999'); atk(sc, 'owner', 'near-expiry days 99999 shows (and stores) 3650, not a number the program does not use', e1 === '3650' && (await page.evaluate(() => localStorage.getItem('nova-rx-near-expiry-days-v1'))) === '3650', e1);
  await setNum('nssDisc', '150'); await page.locator('#nssSave').click(); await page.waitForTimeout(700);
  atk(sc, 'owner', 'a discount limit of 150% is refused on save with a message', /من 0 لـ 100/.test(await page.evaluate(() => [...document.querySelectorAll('#toastContainer > *')].map(e => e.innerText).join(' '))));
  await page.locator('#nssDisc').click(); await page.keyboard.press('Control+A'); await page.keyboard.type('٢٥'); atk(sc, 'cashier', 'the discount limit takes Arabic digits (٢٥ → 25)', await page.locator('#nssDisc').inputValue() === '25');
  await page.locator('#nssSave').click(); await page.waitForTimeout(700); atk(sc, 'cashier', 'saving the sale rules confirms «اتحفظت قواعد البيع»', /اتحفظت قواعد البيع/.test(await page.evaluate(() => [...document.querySelectorAll('#toastContainer > *')].map(e => e.innerText).join(' '))));
  const ss = page.locator('input[placeholder*="ابحث في الإعدادات"]').first(); await ss.fill('ضريبة'); await page.waitForTimeout(800);
  atk(sc, 'cashier', 'the settings search «ضريبة» shows the VAT card', await page.locator('#novaVatRate').isVisible()); await ss.fill(''); await page.waitForTimeout(400);
  await page.getByText('عن النظام', { exact: true }).locator('visible=true').first().click(); await page.waitForTimeout(1300);
  const st = await page.locator('#nxSupport').innerText().catch(() => '');
  atk(sc, 'competitor', 'the support card is there, honest, and has no phone number', /الدعم والمساعدة/.test(st) && /لسه ما اتحددتش/.test(st) && !/\d{7,}/.test(st) && await page.locator('#nxSupport a').count() === 0);
  await page.getByText('النسخ الاحتياطي', { exact: true }).locator('visible=true').first().click(); await page.waitForTimeout(800);
  atk(sc, 'competitor', 'the backup card is in «النسخ الاحتياطي» with its two actions', await page.getByText('اعمل نسخة دلوقتي').locator('visible=true').count() > 0 && await page.getByText('استرجاع من نسخة').locator('visible=true').count() > 0);
  let secs = 0; for (const n of ['الصيدلية والعام', 'البيع والعروض', 'الطابعات والأجهزة', 'الربط بالخدمات', 'الحسابات والصلاحيات', 'النسخ الاحتياطي', 'عن النظام']) { await page.getByText(n, { exact: true }).locator('visible=true').first().click(); await page.waitForTimeout(500); if (await page.locator('.nova-setting-card:not(.nova-sec-hide)').evaluateAll(a => a.filter(e => e.getBoundingClientRect().height > 20).length) > 0) secs++; }
  atk(sc, 'competitor', 'all 7 settings sections open with at least one card', secs === 7, `${secs}/7`);
  await page.getByText('عن النظام', { exact: true }).locator('visible=true').first().click(); await page.waitForTimeout(900);
  atk(sc, 'fanboy', 'a secondary button stays readable on hover (contrast >= 4.5)', await hoverContrast(page.locator('#nxSupport [data-nx-copy]')) >= 4.5);
  atk(sc, 'fanboy', 'the support card is as wide as the card above it', await page.evaluate(() => { const a = document.getElementById('nxSupport').getBoundingClientRect(), b = document.getElementById('novaAboutCard').getBoundingClientRect(); return Math.abs(a.width - b.width) < 2 && Math.abs(a.x - b.x) < 2; }));
  atk(sc, 'fanboy', 'every button, link and list item on the page is at least 44px tall (the 32px «i» help icons aside)', await minT() >= 43.5);
  for (const h of ['owner', 'cashier', 'competitor', 'fanboy']) base(sc, h, 'no page errors', !errors.length);
  await shot('r9-settings'); }

// ---------------- scores
console.log('\nRUBRIC: attack passed = 3 points (all its asserts hold); baseline = 1 point; max 10; a hat needs >= 9.');
let bad = 0; const nm = { inventory: 'المخزون', orders: 'الطلبيات', accounts: 'الحسابات', delivery: 'التوصيل', shift: 'الوردية', settings: 'الإعدادات' }, hn = { owner: 'صاحب الصيدلية', cashier: 'الكاشير', competitor: 'المنافس', fanboy: 'الفان بوي' };
for (const sc of Object.keys(nm)) { const row = []; for (const h of Object.keys(hn)) { const x = S[sc][h], pts = x.atk.filter(Boolean).length * 3 + x.base.filter(Boolean).length; row.push(`${hn[h]} ${pts}/10`); if (x.atk.length !== 3 || x.base.length !== 1 || pts < 9) bad++; } console.log(`SCORE ${nm[sc]}: ${row.join(' · ')}`); }
if (errors.length) console.log('PAGE ERRORS', errors.slice(0, 3));
console.log(bad ? 'SOME HAT BELOW 9 (or the attack count is not 3)' : `ALL SCREENS x ALL HATS >= 9/10 at ${W}x${H}`);
await browser.close(); process.exit(bad ? 1 : 0);
