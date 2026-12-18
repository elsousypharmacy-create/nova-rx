// SUPERSEDED in part by fanboy-r15 (Nova 6th verdict): delivery now ALWAYS needs a named customer, so attack 1 here (item without customer = live delivery) no longer matches the page; run fanboy-r15 for that rule.
// FANBOY-R13 (Nova committee 4th verdict 7/10, hat = الفان بوي, sale screen only): real mouse + keyboard at FB_W x FB_H (1366 and 1920 are the acceptance sizes).
// Attack 1: «توصيل للعميل» does nothing on an empty invoice with no customer (faded, says why, a press changes nothing) and works with an item or with a customer; it cannot stay on when the invoice goes back to empty.
// Attack 2: «إيصال آخر بيعة» names the sale (number and amount, matching the last sale) on a 44px button, nothing cut.
// Attack 3: while a new sale is being made the old receipt is a quiet borderless grey line (confirm is the only strong button), «تأكيد البيع» does not move, and an old receipt cannot be used to wipe the sale in progress (F2 on it only closes it).
// RUBRIC: an attack passes only when ALL its asserts hold = 3 points; baseline (no page errors) = 1 point; 10 max; >= 9 needed. The rubric is the assistant's own, not an independent review.
// Run: python3 -m http.server 8765 &  NOVA_URL=http://127.0.0.1:8765/ FB_W=1920 FB_H=1080 node tests/ux/fanboy-r13.mjs   (SHOTS=dir)
// Run: python3 -m http.server 8765 &  NOVA_URL=http://127.0.0.1:8765/ FB_W=1920 FB_H=1080 node tests/ux/fanboy-r12.mjs   (SHOTS=dir)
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

// ---- attack 1: delivery needs an item or a customer
await page.mouse.move(W / 2, 300); const e0 = await dlvState(); await shot('r13-dlv-blocked');
await mclick('#nxDlv'); await page.waitForTimeout(500); const e1 = await dlvState(); const tt = await toastTxt(); await shot('r13-dlv-blocked-pressed');
atk(0, 'empty invoice, no customer: the delivery row is faded and marked unavailable, with its reason as a tooltip', e0.dis && e0.op < 0.9 && /ضيف صنف أو اختار عميل/.test(e0.title), JSON.stringify(e0));
atk(0, 'pressing it changes nothing (stays off) and a message says what to do first', !e1.on && !e1.swOn && /ضيف صنف أو اختار عميل/.test(tt), JSON.stringify(e1) + ' ' + tt);
await page.waitForTimeout(3500);
await add('بنادول'); await page.waitForTimeout(900); const e2 = await dlvState(); await page.locator('#nxDlv').click(); await page.waitForTimeout(400); const e3 = await dlvState(); await shot('r13-dlv-on');
// delivery ON, then the only item is removed: it must not stay on with an empty invoice and no customer
await page.locator('#invoiceTableBody tr[data-id] .btn-icon-del').first().click(); await page.waitForTimeout(1500);
const e4 = await dlvState(); const n4 = await lines();
await page.locator('#btnAddLoyalty').click(); await page.waitForTimeout(400); await page.keyboard.type('01012345679'); await page.waitForTimeout(500); await page.keyboard.press('Enter'); await page.waitForTimeout(600);
await page.locator('#novaQrName').fill('عميل اختبار'); await page.locator('#novaQuickRegForm button[type=submit]').click(); await page.waitForTimeout(1500); const e5 = await dlvState(); await shot('r13-dlv-customer');
atk(0, 'with an item the delivery row is live and switches on; with a customer and no items it is live too; empty again without a customer it is blocked', !e2.dis && e3.on && e5.dis === false && n4 === 0 && e4.dis && !e4.on && !e4.swOn, JSON.stringify({ item: e2, pressed: e3, emptyAgain: [e4, n4], customer: e5 }));

// ---- attack 2: the receipt button names the sale
await page.reload(); await readyAny(); await page.waitForTimeout(500);
const r0 = await page.evaluate(() => { const b = document.getElementById('nxRcpt'); return { dis: b.disabled, txt: b.innerText.trim() }; });
await sale(); await page.mouse.move(W / 2, 200); await page.waitForFunction(() => !document.getElementById('novaSaleDone'), null, { timeout: 9000 }).catch(() => {}); await page.waitForTimeout(600);
const last = await page.evaluate(() => { const x = window.novaSales.list().slice(-1)[0]; return { no: String(x.number), total: (Math.round(Number(x.total) * 100) / 100).toFixed(2) }; });
const r1 = await page.evaluate(() => { const b = document.getElementById('nxRcpt'), r = b.getBoundingClientRect(); return { dis: b.disabled, txt: b.innerText.replace(/\s+/g, ' ').trim(), h: Math.round(r.height), w: Math.round(r.width), cut: b.scrollWidth > b.clientWidth + 1 || b.scrollHeight > b.clientHeight + 1, aria: b.getAttribute('aria-label') || '' }; });
await shot('r13-receipt-named');
atk(1, 'before any sale the receipt button is off and says only «إيصال آخر بيعة»', r0.dis && /إيصال آخر بيعة/.test(r0.txt) && !/S-\d/.test(r0.txt), JSON.stringify(r0));
atk(1, `after a sale it shows that sale's number (${last.no}) and amount (${last.total} ج.م)`, !r1.dis && r1.txt.includes(last.no) && r1.txt.includes(last.total) && r1.txt.includes('ج.م'), JSON.stringify(r1));
atk(1, 'the named button is 44px+ tall, nothing cut off, and its spoken label carries the number and amount', r1.h >= 43.5 && !r1.cut && r1.aria.includes(last.no) && r1.aria.includes(last.total), JSON.stringify(r1));

// ---- attack 3: quiet during a new sale
const gA = await geo();
await add('بنادول'); await page.waitForTimeout(900); const gB = await geo();
const st = await page.evaluate(() => { const b = document.getElementById('nxRcpt'), c = getComputedStyle(b), cf = getComputedStyle(document.getElementById('btnCheckout')); let bg = 'rgba(0, 0, 0, 0)', e = b.parentElement; while (e && /rgba\(0, 0, 0, 0\)|transparent/.test(bg)) { bg = getComputedStyle(e).backgroundColor; e = e.parentElement; } return { quiet: b.classList.contains('nx-quiet'), bg: c.backgroundColor, bd: c.borderTopColor, col: c.color, fw: +c.fontWeight, under: bg, cbg: cf.backgroundColor, dis: b.disabled, txt: b.innerText.replace(/\s+/g, ' ').trim() }; });
await shot('r13-receipt-quiet');
const calm = st.quiet && /rgba\(0, 0, 0, 0\)|transparent/.test(st.bg) && /rgba\(0, 0, 0, 0\)|transparent/.test(st.bd) && st.fw <= 600 && contrast(st.col, st.under.startsWith('rgba(0, 0, 0, 0)') ? 'rgb(245, 245, 247)' : st.under) >= 4.5;
atk(2, 'during a new sale the old receipt button is quiet: no fill, no border, lighter weight, still readable (contrast 4.5+), and still names the old sale', calm && st.txt.includes(last.no) && !st.dis, JSON.stringify(st));
atk(2, '«تأكيد البيع» and the receipt button keep the same place whether a sale is being made or not (nothing jumps)', same(gA.conf, gB.conf) && same(gA.rc, gB.rc), JSON.stringify([gA.conf, gB.conf, gA.rc, gB.rc]));
await page.locator('#nxRcpt').click(); await page.waitForTimeout(900); await shot('r13-old-receipt-over-sale');
const old = await page.evaluate(() => ({ open: document.getElementById('receiptModal').classList.contains('active'), btn: document.getElementById('btnReceiptNewSale').textContent.trim(), n: window.novaCartLines().length }));
await page.keyboard.press('F2'); await page.waitForTimeout(700);
const after = await page.evaluate(() => ({ open: document.getElementById('receiptModal').classList.contains('active'), n: window.novaCartLines().length, btn: document.getElementById('btnReceiptNewSale').textContent.trim() }));
atk(2, 'an old receipt opened during a new sale says «رجوع للبيعة الجارية» and F2 on it only closes it: the sale in progress keeps its items', old.open && /رجوع للبيعة الجارية/.test(old.btn) && old.n > 0 && !after.open && after.n === old.n && /فاتورة جديدة/.test(after.btn), JSON.stringify([old, after]));

// ---------------- scores
const base = !errors.length; if (!base) console.log('PAGE ERRORS', errors.slice(0, 3));
const pts = A.map(a => (a.length >= 3 && a.every(Boolean) ? 3 : 0)); const total = pts.reduce((a, b) => a + b, 0) + (base ? 1 : 0);
console.log(`\nRUBRIC: attack passed = 3 points (all its asserts hold, at least 3 per attack); baseline = 1; max 10; >= 9 needed.`);
console.log(`الفان بوي (شاشة البيع) at ${W}x${H}: ${total}/10  attacks [${pts.join(',')}] counts [${A.map(a => a.length).join(',')}] baseline ${base ? 1 : 0}`);
const pass = total >= 9 && A.every(a => a.length >= 3);
console.log(pass ? `FANBOY >= 9/10 at ${W}x${H}` : 'BELOW 9 (or an attack has fewer than 3 asserts)');
await browser.close(); process.exit(pass ? 0 : 1);
