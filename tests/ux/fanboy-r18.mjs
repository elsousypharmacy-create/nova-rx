// SUPERSEDED IN PART (R19): the empty-invoice asserts here (empty hides discount/pay rows/WhatsApp/usage-print; item state larger than empty) are replaced by tests/ux/fanboy-r19.mjs (zero movement between states, quiet disabled rows).
// FANBOY-R18 (Nova 9th verdict 8/10, hat = الفان بوي, sale screen, ALL remaining defects in one round): real mouse + keyboard at FB_W x FB_H (1366 and 1920 are the acceptance sizes).
// Attack 1: the pay column is ONE compact block (gaps <= 12px, no dead space inside, discount full width, short mouse path), «ج.م» beside every amount and never clipped, a quiet empty invoice.
// Attack 2: every icon has its Arabic name and a 44px target (settings inside the strip), credit-limit field like its neighbours, remove-customer mark 44px+, search placeholder never under the chip.
// Attack 3: suppliers window (title wording, list comes back after closing, clicking the field reopens it) and the search list stays inside the screen at 1024 / 1093 / 1366 / 1920.
// RUBRIC: an attack passes only when ALL its asserts hold = 3 points; baseline (no page errors) = 1 point; 10 max; >= 9 needed. The rubric is the assistant's own, not an independent review.
// Run: python3 -m http.server 8765 &  NOVA_URL=http://127.0.0.1:8765/ FB_W=1920 FB_H=960 SHOTS=preview-shots/r18 node tests/ux/fanboy-r18.mjs

import { chromium } from '@playwright/test';
import { readFileSync } from 'node:fs';
const BASE = (process.env.NOVA_URL || process.env.NOVA_UX_URL || 'http://127.0.0.1:8765/').replace(/\/?$/, '/');
const snap = JSON.parse(readFileSync(new URL('../../data/emergency-stock.json', import.meta.url), 'utf8'));
snap.items.push({ code: '9900021', namear: 'كونكور تجريبي 5 30 حبة', price: 10, units: 200 }, { code: '9900022', namear: 'كونكور تجريبي 10 30 حبة', price: 20, units: 200 }, { code: '9900011', namear: 'صنف حجم تجريبي 100 مل', price: 10, units: 200 }, { code: '9900012', namear: 'صنف حجم تجريبي 200 مل', price: 20, units: 200 }, { code: '9900013', namear: 'صنف وزن تجريبي 5 جم', price: 10, units: 200 }, { code: '9900014', namear: 'صنف وزن تجريبي 10 جم', price: 20, units: 200 }, { code: '9900015', namear: 'صنف تركيز تجريبي 250 مجم', price: 10, units: 200 }, { code: '9900016', namear: 'صنف تركيز تجريبي 500 مجم', price: 20, units: 200 }, { code: '9900001', namear: 'بانادول اكسترا 24 قرص', price: 54, units: 200 }, { code: '9900002', namear: 'فيتامين سي 1000 فوار', price: 55, units: 200 }, { code: '9900003', namear: 'صنف اختبار تسعة واربعين', price: 49, units: 200 });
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


const A = [[], [], []]; const atk = (i, n, c, d = '') => { A[i].push(!!c); console.log((c ? 'PASS ' : 'FAIL ') + `[attack ${i + 1}] ` + n + (d ? '  ' + d : '')); };
const hit = (a, b) => a && b && a.l < b.r && a.r > b.l && a.t < b.b && a.b > b.t;
const rectOf = sel => page.evaluate(sel => { const e = document.querySelector(sel); if (!e) return null; const r = e.getBoundingClientRect(); return r.width > 0 ? { l: r.left, t: r.top, r: r.right, b: r.bottom } : null; }, sel);
await page.getByRole('button', { name: 'افتح الوردية' }).first().click(); await page.waitForTimeout(600);
await page.locator('.nso-amt').fill('500'); await page.locator('#nsoWho').fill('منى'); await page.locator('.nso-actions button[type=submit]').click(); await page.waitForTimeout(700);
await page.waitForTimeout(2500);




const geo = () => page.evaluate(() => { const r = s => { const e = document.querySelector(s); if (!e) return null; const b = e.getBoundingClientRect(); return b.width > 0 ? { l: Math.round(b.left), t: Math.round(b.top), b: Math.round(b.bottom), w: Math.round(b.width), h: Math.round(b.height) } : null; }; return { conf: r('#btnCheckout'), dlv: r('#nxDlv'), rc: r('#nxRcpt'), ih: innerHeight }; });
const same = (a, b) => a && b && ['l', 't', 'w', 'h'].every(k => Math.abs(a[k] - b[k]) <= 1);
const dlvState = () => page.evaluate(() => { const k = document.getElementById('nxDlv'), sw = document.getElementById('novaDlvSwitch'); return { dis: k.getAttribute('aria-disabled') === 'true', on: k.classList.contains('on'), swOn: !!sw && sw.classList.contains('on'), op: +getComputedStyle(k).opacity, title: k.title }; });
const toastTxt = () => page.evaluate(() => [...document.querySelectorAll('#toastContainer .toast')].map(t => t.textContent).join('|'));
const sale = async (q = 'بنادول') => { await add(q); await page.waitForTimeout(900); for (let t = 0; t < 4; t++) { const c = page.locator('#nxP_cash'); await c.click(); await page.waitForTimeout(150); await page.keyboard.press('Control+A'); await page.keyboard.type('500', { delay: 20 }); await page.waitForTimeout(350); if (await page.locator('#btnCheckout').getAttribute('aria-disabled') !== 'true') break; } const n0 = await nSales(); await page.locator('#btnCheckout').click({ timeout: 8000 }); await page.waitForFunction(n => window.novaSales.list().length > n, n0, { timeout: 8000 }); await page.waitForTimeout(250); };
const mclick = async sel => { const b = await page.locator(sel).boundingBox(); await page.mouse.click(b.x + b.width / 2, b.y + b.height / 2); };
const lines = () => page.evaluate(() => window.novaCartLines().length);




const openSearch = async q => { const s0 = page.locator('#mainSearchInput'); await s0.click(); await s0.fill(''); await s0.type(q, { delay: 10 }); await page.waitForSelector('#suggestionsBox .suggestion-item', { state: 'visible' }); await page.waitForTimeout(800); };

const Z = () => page.evaluate(() => { const r = document.querySelector('.pos-root'); return r && r.offsetWidth ? r.getBoundingClientRect().width / r.offsetWidth : 1; });
const R = sel => page.evaluate(sel => { const e = document.querySelector(sel); if (!e) return null; const b = e.getBoundingClientRect(); return b.width > 0 ? { l: b.left, t: b.top, r: b.right, b: b.bottom, w: b.width, h: b.height, cx: b.left + b.width / 2, cy: b.top + b.height / 2 } : null; }, sel);
const vis = sel => page.evaluate(sel => { const e = document.querySelector(sel); return !!e && e.getClientRects().length > 0 && getComputedStyle(e).visibility !== 'hidden'; }, sel);
const choices = () => page.evaluate(() => { const ok = e => { if (!e.getClientRects().length) return false; const c = getComputedStyle(e); if (c.visibility === 'hidden' || c.display === 'none' || +c.opacity === 0) return false; if (e.disabled || e.getAttribute('aria-disabled') === 'true') return false; const b = e.getBoundingClientRect(); return b.width > 0 && b.height > 0 && b.bottom > 0 && b.top < innerHeight && b.right > 0 && b.left < innerWidth; }; const all = [...document.querySelectorAll('button,a[href],input:not([type=hidden]),select,textarea,[role=button]')].filter(ok); const nav = all.filter(e => e.closest('.nova-nav')); return { total: all.length, nav: nav.length, sale: all.length - nav.length, ids: all.filter(e => !e.closest('.nova-nav')).map(e => e.id || e.className.toString().slice(0, 20)) }; });
const pseudo = (sel, p, prop) => page.evaluate(([sel, p, prop]) => { const e = document.querySelector(sel); return e ? getComputedStyle(e, p)[prop] : null; }, [sel, p, prop]);
const textW = (txt, font) => page.evaluate(([t, f]) => { const c = document.createElement('canvas').getContext('2d'); c.font = f; return c.measureText(t).width; }, [txt, font]);
const z = await Z();
// ---------------- EMPTY invoice
await page.mouse.move(5, 300); await page.waitForTimeout(300);
const empty = { ch: await choices(), disc: await vis('#discountControls'), more: await vis('#nxPayMore'), tag: await vis('#btnSaleLabels'), wa: await vis('#novaWaBtn'), tile: await R('.totals-breakdown>.grand-total'), num: await R('#displayGrandTotal'), dlv: await R('#nxDlv'), conf: await R('#btnCheckout'), rc: await R('#nxRcpt'), search: await R('#mainSearchInput') };
await shot('r18-empty');
console.log('EMPTY choices', JSON.stringify({ total: empty.ch.total, nav: empty.ch.nav, sale: empty.ch.sale }), empty.ch.ids.join(','));
// ---------------- one item
await add('بنادول'); await page.waitForTimeout(900);
await page.mouse.move(5, 300); await page.waitForTimeout(300);
const item = { ch: await choices(), disc: await vis('#discountControls'), more: await vis('#nxPayMore'), tag: await vis('#btnSaleLabels'), wa: await vis('#novaWaBtn') };
console.log('WITH ITEM choices', JSON.stringify({ total: item.ch.total, nav: item.ch.nav, sale: item.ch.sale }), item.ch.ids.join(','));
await shot('r18-item');
const blk = await page.evaluate(() => { const g = s => { const e = document.querySelector(s); if (!e || !e.getClientRects().length) return null; const b = e.getBoundingClientRect(); return { t: b.top, b: b.bottom, l: b.left, r: b.right, h: b.height, w: b.width }; }; const seq = ['.totals-breakdown>.grand-total', '#discountControls', '.nx-pp-list', '#nxPayRem', '#nxDlv', '#btnCheckout', '#nxRcpt'].map(g).filter(Boolean); return { seq, foot: g('.invoice-footer'), disc: g('#nxDiscBtn'), tile: g('.totals-breakdown>.grand-total'), conf: g('#btnCheckout'), search: g('#mainSearchInput') }; });
const zz = await Z(); const gaps = blk.seq.slice(1).map((c, i) => (c.t - blk.seq[i].b) / zz);
const inside = (blk.seq[blk.seq.length - 1].b - blk.seq[0].t - blk.seq.reduce((a, c) => a + c.h, 0) - gaps.reduce((a, g) => a + g * zz, 0)) / zz;
const path = (blk.conf.t + blk.conf.b) / 2 - (blk.search.t + blk.search.b) / 2; // vertical distance centre of search -> centre of confirm (same metric as the R17 numbers)
console.log('BLOCK gaps(css px)', gaps.map(g => g.toFixed(1)).join(','), 'dead inside', inside.toFixed(1), 'discount w/tile w', blk.disc.w.toFixed(0), blk.tile.w.toFixed(0), 'search->confirm vertical distance (drawn px)', path.toFixed(0));
atk(0, 'pay column = ONE block: every gap between tile, discount, paid, remaining, delivery, confirm is 0..12px (css px)', gaps.length >= 5 && gaps.every(g => g >= -0.5 && g <= 12.5), gaps.map(g => g.toFixed(1)).join(','));
atk(0, 'no dead space inside the block (sum of heights + gaps = block height), and the footer is as tall as its content', Math.abs(inside) <= 2 && Math.abs(blk.foot.h - (blk.seq[blk.seq.length - 1].b - blk.seq[0].t)) <= 3, `inside ${inside.toFixed(1)}`);
atk(0, '«إضافة خصم» is full column width (== the total tile width)', Math.abs(blk.disc.w - blk.tile.w) <= 2, `${blk.disc.w.toFixed(0)} vs ${blk.tile.w.toFixed(0)}`);
atk(0, 'mouse path search -> confirm is clearly shorter than before (R17: 741 drawn px at 1920, ~368 at 1366): <= 75% of that at 1920, <= 520 at 1366', W >= 1700 ? path <= 0.75 * 741 : path <= 520, `${path.toFixed(0)}`);
atk(0, 'empty invoice: discount, «طرق تانية», usage-print and WhatsApp are not shown; with the first item they all appear', !empty.disc && !empty.more && !empty.tag && !empty.wa && item.disc && item.more && item.tag && item.wa, JSON.stringify([empty.disc, empty.more, empty.tag, empty.wa, item.disc, item.more, item.tag, item.wa]));
atk(0, 'empty invoice shows at most 12 choices in all (nav tabs included) and at most 5 sale choices; the item state is larger', empty.ch.total <= 12 && empty.ch.sale <= 5 && item.ch.total > empty.ch.total, `empty ${empty.ch.total} (nav ${empty.ch.nav} + sale ${empty.ch.sale}), item ${item.ch.total}`);
// «ج.م» everywhere
const unit = await page.evaluate(() => { const t = s => { const e = document.querySelector(s); return e ? e.textContent : ''; }; return { tile: t('.totals-breakdown>.grand-total'), rem: t('#nxPayRem') }; });
const uPrice = await pseudo('#invoiceTableBody td.col-price', '::after', 'content'), uTotal = await pseudo('#invoiceTableBody td.col-total', '::after', 'content'), uCash = await pseudo('#nxP_cash', null, 'fontSize'), uCashRow = await page.evaluate(() => { const r = document.querySelector('.nx-pp-row[data-k=cash]'); return r ? getComputedStyle(r, '::after').content : null; });
const fsNum = parseFloat(await pseudo('#invoiceTableBody td.col-price', null, 'fontSize')), fsUnit = parseFloat(await pseudo('#invoiceTableBody td.col-price', '::after', 'fontSize'));
atk(0, '«ج.م» beside every amount: cart price, cart total, paid field, tile, remaining', /ج\.م/.test(uPrice) && /ج\.م/.test(uTotal) && /ج\.م/.test(uCashRow) && /ج\.م/.test(unit.tile) && /ج\.م/.test(unit.rem), JSON.stringify([uPrice, uTotal, uCashRow]));
const clip = await page.evaluate(() => { const num = document.getElementById('displayGrandTotal'), tile = num.closest('.grand-total'), nb = num.getBoundingClientRect(), tb = tile.getBoundingClientRect(); const sp = document.querySelector('#nxPayRem'); return { under: tb.bottom - nb.bottom, over: num.scrollHeight - num.clientHeight, tileh: tb.height }; });
atk(0, 'total tile: room under the number (the tail of «ج.م» is not on the edge) with an item and on the empty invoice', clip.under >= 6 && (empty.tile.b - empty.num.b) >= 6, `item under ${clip.under.toFixed(1)} empty under ${(empty.tile.b - empty.num.b).toFixed(1)}`);
await openSearch('بنادول');
const sr = await page.evaluate(() => [...document.querySelectorAll('#suggestionsBox .suggestion-item')].slice(0, 6).map(it => { const p = it.querySelector('.sugg-price'); return p ? { t: p.textContent.trim(), clip: p.scrollHeight - p.clientHeight, under: it.getBoundingClientRect().bottom - p.getBoundingClientRect().bottom } : null; }).filter(Boolean));
atk(0, 'search rows: price carries «ج.م», not clipped, room under it', sr.length > 0 && sr.every(x => /ج\.م/.test(x.t) && x.clip <= 1 && x.under >= 2), JSON.stringify(sr.slice(0, 2)));
await shot('r18-search-rows');
await page.keyboard.press('Escape'); await page.locator('#mainSearchInput').fill(''); await page.waitForTimeout(200);
await page.mouse.move(5, 300);
// ---------------- icons
const strip = await page.evaluate(() => { const tabs = [...document.querySelectorAll('.nova-nav>.nova-tab:not(.nova-tab-gear), .nova-nav>#novaWaBtn')].filter(e => e.getClientRects().length).map(e => e.getBoundingClientRect()); const g = document.querySelector('.nova-tab-gear'); const gb = g.getBoundingClientRect(); return { l: Math.min(...tabs.map(b => b.left)), r: Math.max(...tabs.map(b => b.right)), g: { l: gb.left, r: gb.right, w: gb.width, h: gb.height }, gl: getComputedStyle(g, '::after').content, gap: Math.min(...tabs.map(b => Math.abs(b.left - gb.right))) }; });
const named = await page.evaluate(() => { const o = s => { const e = document.querySelector(s); if (!e || !e.getClientRects().length) return null; const b = e.getBoundingClientRect(); const vt = [...e.querySelectorAll('span')].filter(x => getComputedStyle(x).display !== 'none').map(x => x.textContent.trim()).join(' '); return { w: b.width, h: b.height, t: vt }; }; return { wa: o('#novaWaBtn'), more: o('#btnSaleMore'), tag: o('#btnSaleLabels') }; });
await shot('r18-icons');
atk(1, 'settings icon is INSIDE the centered strip next to the other tabs (no tab farther than 12px away) and says «إعدادات»', strip.g.l >= strip.l - 400 && strip.g.r <= strip.r + 400 && strip.gap <= 12 && /إعدادات/.test(strip.gl) && strip.g.w >= 44 && strip.g.h >= 44, JSON.stringify({ gap: strip.gap, w: strip.g.w, h: strip.g.h, lab: strip.gl }));
atk(1, 'WhatsApp, «المزيد» and usage-print each show an Arabic name and are >= 44px (css px) in both directions', named.wa && /واتساب/.test(named.wa.t) && named.more && /المزيد/.test(named.more.t) && named.tag && /طباعة الاستعمال/.test(named.tag.t) && named.wa.w >= 44 && named.wa.h >= 44 && [named.more, named.tag].every(x => x.w >= 44 * z - 1 && x.h >= 44 * z - 1), JSON.stringify(named));
// credit limit + remove-customer
await mclick('#btnAddLoyalty'); await page.waitForTimeout(400); await page.keyboard.type('01012345679'); await page.keyboard.press('Enter'); await page.waitForSelector('#novaQrLimit', { timeout: 8000 }); await page.waitForTimeout(300);
await page.locator('#novaQrPhone').click(); await page.waitForTimeout(150); const cl = await page.evaluate(() => { const f = id => { const e = document.getElementById(id), c = getComputedStyle(e); return { bg: c.backgroundColor, col: c.color, bd: c.border, rad: c.borderRadius, h: e.getBoundingClientRect().height }; }; return { name: f('novaQrName'), lim: f('novaQrLimit') }; });
 await page.locator('#novaQrLimit').click(); await page.keyboard.type('1500'); const limV = await page.locator('#novaQrLimit').inputValue();
await shot('r18-credit-limit');
atk(1, 'credit-limit field in the new-customer window: same background, text colour, border and radius as the name field, and typeable', cl.name.bg === cl.lim.bg && cl.name.col === cl.lim.col && cl.name.bd === cl.lim.bd && cl.name.rad === cl.lim.rad && limV === '1500', JSON.stringify(cl));
await page.locator('#novaQrName').fill('عميل اختبار'); await page.locator('#novaQuickRegForm button[type=submit]').click(); await page.waitForTimeout(900); await page.mouse.move(5, 300);
const cx = await R('#novaCustCardX'); await shot('r18-remove-customer');
atk(1, 'remove-customer mark: hit area >= 44x44 css px', cx && cx.w >= 44 * z - 1 && cx.h >= 44 * z - 1, cx ? `${cx.w.toFixed(0)}x${cx.h.toFixed(0)} z=${z}` : 'none');
await mclick('#novaCustCardX'); await page.waitForTimeout(500);
// placeholder vs chip at several widths
const ph = [];
for (const [pw, phh] of [[1024, 768], [1093, 768], [1366, 768], [1600, 900], [1920, 960]]) {
  await page.setViewportSize({ width: pw, height: phh }); await page.waitForTimeout(900);
  const m = await page.evaluate(() => { const i = document.getElementById('mainSearchInput'), ch = document.getElementById('searchModeTag'), cs = getComputedStyle(i), r = i.getBoundingClientRect(), c = ch.getBoundingClientRect(), root = document.querySelector('.pos-root'), zz = root.offsetWidth ? root.getBoundingClientRect().width / root.offsetWidth : 1; return { ph: i.getAttribute('placeholder'), font: cs.fontWeight + ' ' + cs.fontSize + ' ' + cs.fontFamily, padR: parseFloat(cs.paddingRight) * zz, padL: parseFloat(cs.paddingLeft) * zz, il: r.left, ir: r.right, cl: c.left, cr: c.right, ct: c.top, cb: c.bottom, rt: r.top, rb: r.bottom, dir: getComputedStyle(i).direction, zz }; });
  const tw = await textW(m.ph, m.font) * m.zz;
  const textRight = m.ir - m.padR, textLeft = textRight - tw; const chipInside = m.cl >= m.il && m.cr <= m.ir;
  const free = chipInside ? (m.dir === 'rtl' ? m.cl - textRight : textLeft - m.cr) : 0;
  ph.push({ pw, ph: m.ph, tw: Math.round(tw), padR: Math.round(m.padR), padL: Math.round(m.padL), chipL: Math.round(m.cl), chipR: Math.round(m.cr), inL: Math.round(m.il), inR: Math.round(m.ir), textR: Math.round(textRight), textL: Math.round(textLeft), inside: chipInside, dir: m.dir, gapToChip: Math.round(free) });
  if (pw === 1366 || pw === 1920) await shot('r18-placeholder-' + pw);
}
console.log('PLACEHOLDER', JSON.stringify(ph));
await page.setViewportSize({ width: W, height: H }); await page.waitForTimeout(800);
atk(1, 'search placeholder: the chip never covers the field (input and chip do not overlap) and the placeholder text is whole (fits the input content box) at every width 1024..1920', ph.every(x => (x.inR <= x.chipL + 1 || x.chipR <= x.inL + 1) && x.tw <= Math.max(0, x.inR - x.inL - x.padR - x.padL) + 2 && x.textL >= x.inL), JSON.stringify(ph.map(x => [x.pw, x.ph, x.tw, x.inR, x.chipL])));
// ---------------- suppliers window
await openSearch('بنادول');
const rowNm = await page.evaluate(() => { const it = document.querySelector('#suggestionsBox .suggestion-item .su-btn'); const row = it && it.closest('.suggestion-item'); const nm = row && (row.querySelector('.nx-nm') || row.querySelector('.sugg-primary')); return { nm: nm ? nm.textContent.trim() : '', btn: it ? it.textContent.trim() : '' }; });
const suB = await R('#suggestionsBox .suggestion-item .su-btn'); const suWord = rowNm.btn;
atk(2, 'search-row supplier button is named «الموردين» (not a bare lens) and is >= 44px high', /الموردين/.test(suWord) && suB && suB.h >= 44 * z - 1, `${suWord} ${suB && suB.h.toFixed(0)}`);
await mclick('#suggestionsBox .suggestion-item .su-btn >> nth=0'); await page.waitForSelector('#novaSupplierBackdrop .modal-card', { timeout: 8000 }); await page.waitForTimeout(1200);
const ttl = await page.evaluate(() => document.querySelector('#novaSupplierBackdrop h3').textContent.trim());
await shot('r18-suppliers');
atk(2, 'suppliers window title uses the same spacing as the search row («24 حبة» not «24حبة»)', /\d \S/.test(ttl) && !/\d[ء-ي]/.test(ttl) && !/[ء-ي]\d/.test(ttl), `title «${ttl}» row «${rowNm.nm}»`);
const valBefore = await page.locator('#mainSearchInput').inputValue();
await mclick('#novaSupplierBackdrop [data-close]'); await page.waitForTimeout(700);
const back = await page.evaluate(() => ({ open: document.getElementById('suggestionsBox').classList.contains('open'), n: document.querySelectorAll('#suggestionsBox .suggestion-item').length, vis: document.getElementById('suggestionsBox').getClientRects().length > 0, foc: document.activeElement && document.activeElement.id, v: document.getElementById('mainSearchInput').value }));
await shot('r18-suppliers-closed');
atk(2, 'closing the suppliers window: the result list is back without retyping, the text is unchanged and the cursor is in the search field', back.open && back.n > 0 && back.vis && back.foc === 'mainSearchInput' && back.v === valBefore, JSON.stringify(back));
await page.keyboard.press('Escape'); await page.waitForTimeout(300);
const gone = await page.evaluate(() => !document.getElementById('suggestionsBox').classList.contains('open'));
await page.mouse.click(5, 400); await page.waitForTimeout(200);
await mclick('#mainSearchInput'); await page.waitForTimeout(900);
const re = await page.evaluate(() => ({ open: document.getElementById('suggestionsBox').classList.contains('open'), n: document.querySelectorAll('#suggestionsBox .suggestion-item').length }));
atk(2, 'clicking the search field (it has text) opens the list again at any time', re.open && re.n > 0, JSON.stringify({ gone, re }));
// list edge at 1024 / 1093 / 1366 / 1920
const edge = [];
for (const [pw, phh] of [[1024, 768], [1093, 768], [1366, 768], [1920, 960]]) {
  await page.setViewportSize({ width: pw, height: phh }); await page.waitForTimeout(900);
  await page.locator('#mainSearchInput').fill(''); await openSearch('بنادول');
  const e = await page.evaluate(() => { const b = document.getElementById('suggestionsBox').getBoundingClientRect(); const i = document.getElementById('mainSearchInput').getBoundingClientRect(); return { l: Math.round(b.left), r: Math.round(b.right), iw: innerWidth, il: Math.round(i.left), ir: Math.round(i.right) }; });
  edge.push({ pw, ...e }); if (pw === 1024 || pw === 1920) await shot('r18-list-edge-' + pw);
}
console.log('LIST EDGE', JSON.stringify(edge));
atk(2, 'search list stays whole inside the screen at 1024, 1093, 1366, 1920 (0 <= left, right <= width)', edge.every(e => e.l >= 0 && e.r <= e.iw), JSON.stringify(edge.map(e => [e.pw, e.l, e.r])));
await page.setViewportSize({ width: W, height: H }); await page.waitForTimeout(600);
// add-customer window (accounts page)
await page.goto(BASE + 'index.html#customers'); await readyAny(); await page.waitForSelector('#novaCustAdd', { timeout: 15000 }); await mclick('#novaCustAdd'); await page.waitForSelector('#novaCaLimit', { timeout: 8000 });
const cal = await page.evaluate(() => { const f = id => { const c = getComputedStyle(document.getElementById(id)); return [c.backgroundColor, c.color, c.border].join('|'); }; return { n: f('novaCaName'), l: f('novaCaLimit') }; });
await shot('r18-add-customer');
atk(2, 'credit-limit field in the add-customer window equals its neighbours too', cal.n === cal.l, JSON.stringify(cal));

// ---------------- scores
const base = !errors.length; if (!base) console.log('PAGE ERRORS', errors.slice(0, 3));
const pts = A.map(a => (a.length >= 3 && a.every(Boolean) ? 3 : 0)); const total = pts.reduce((a, b) => a + b, 0) + (base ? 1 : 0);
console.log(`\nRUBRIC: attack passed = 3 points (all its asserts hold, at least 3 per attack); baseline = 1; max 10; >= 9 needed.`);
console.log(`الفان بوي (شاشة البيع) at ${W}x${H}: ${total}/10  attacks [${pts.join(',')}] counts [${A.map(a => a.length).join(',')}] baseline ${base ? 1 : 0}`);
const pass = total >= 9 && A.every(a => a.length >= 3);
console.log(pass ? `FANBOY >= 9/10 at ${W}x${H}` : 'BELOW 9 (or an attack has fewer than 3 asserts)');
await browser.close(); process.exit(pass ? 0 : 1);
