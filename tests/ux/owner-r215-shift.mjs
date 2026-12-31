// R215 acceptance (shift screen, pharmacy owner member 2 of 4): only this round's four items, real mouse, at 1366x768 and 1920x959.
// Run: NOVA_URL=http://127.0.0.1:8767/ FB_W=1920 FB_H=959 node tests/ux/owner-r215-shift.mjs
// The server must map /purchases -> purchases.html like the Worker does (tools/delivery-dev-server.mjs does; python's http.server does not).
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
const req = createRequire(import.meta.url); let pw; try { pw = req('@playwright/test'); } catch { pw = req('playwright'); }
const BASE = (process.env.NOVA_URL || 'http://127.0.0.1:8767/').replace(/\/?$/, '/');
const snap = JSON.parse(readFileSync(new URL('../../data/emergency-stock.json', import.meta.url), 'utf8'));
const W = +(process.env.FB_W || 1920), H = +(process.env.FB_H || 959), SHOTS = process.env.SHOTS || '';
const browser = await pw.chromium.launch({ executablePath: process.env.CHROME_PATH || undefined, args: ['--no-sandbox'] });
const ctx = await browser.newContext({ viewport: { width: W, height: H }, locale: 'ar-EG', serviceWorkers: 'block' });
await ctx.route('**/*', r => { const u = r.request().url(); return u.startsWith(BASE.slice(0, -1)) || u.startsWith('data:') || u.startsWith('blob:') ? r.continue() : r.abort(); });
const page = await ctx.newPage(); const errors = []; page.on('pageerror', e => errors.push(String(e.message || e)));
await ctx.route('**/emergency/stock.json', r => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(snap) }));
await page.addInitScript(() => { try { if (!sessionStorage.getItem('s')) { localStorage.clear(); sessionStorage.setItem('s', '1'); } localStorage.setItem('nova-rx-language', 'ar'); localStorage.setItem('nova-ux1212', 'on'); localStorage.setItem('nova-fullscreen', 'off'); } catch {} window.print = () => {}; window.NOVA_STOCK_PROBE = true; });
const sleep = ms => page.waitForTimeout(ms);
const ev = (body, arg) => page.evaluate(new Function('arg', body), arg);
let fails = 0, passes = 0;
const K = (item, name, ok, d = '') => { if (ok) passes++; else fails++; console.log((ok ? 'PASS ' : 'FAIL ') + `[item ${item}] ` + name + (ok || !d ? '' : '  ' + String(typeof d === 'string' ? d : JSON.stringify(d)).slice(0, 800))); };
const M = (k, v) => console.log('  MEASURED ' + k + ': ' + (typeof v === 'string' ? v : JSON.stringify(v)));
const shot = async n => { if (SHOTS) await page.screenshot({ path: `${SHOTS}/r215-${n}-${W}.png` }); };
const txtOf = sel => ev(`const e=document.querySelector(arg); return e? e.innerText.replace(/\\s+/g,' ').trim() : null;`, sel);
const approvalUp = () => page.locator('#novaSaleApproval').isVisible().catch(() => false);
const approve = async (who, why) => { await page.locator('#novaSaUser').waitFor({ timeout: 5000 }); await page.locator('#novaSaUser').fill(who); if (why != null && await page.locator('#novaSaWhy').count()) await page.locator('#novaSaWhy').fill(why); await page.locator('#novaSaleApproval [data-sa-ok]').click(); await sleep(1000); };
const lsj = k => ev(`try { return JSON.parse(localStorage.getItem(arg)); } catch (e) { return null; }`, k);
const gotoTab = async p => { await page.locator(`.nova-tab[data-page="${p}"], [data-page="${p}"]`).first().click(); await sleep(1100); };
/* what the eye sees of an element: it is laid out, not hidden, and the element on top at its centre is itself (nothing covers it) */
const seen = sel => ev(`const e=document.querySelector(arg); if(!e||!e.getClientRects().length) return {ok:false,why:'absent'}; const cs=getComputedStyle(e); const r=e.getBoundingClientRect(); if(cs.visibility==='hidden'||cs.display==='none'||r.width<2||r.height<2) return {ok:false,why:'hidden'}; const x=r.left+r.width/2,y=r.top+r.height/2; const t=document.elementFromPoint(x,y); return {ok: !!t&&(t===e||e.contains(t)), why: t&&(t.id||t.className)||'none', r:[Math.round(r.left),Math.round(r.top),Math.round(r.right),Math.round(r.bottom)]};`, sel);
const frameInfo = () => ev(`const f=document.getElementById('novaPurFrame'); const cs=f&&getComputedStyle(f); const r=f&&f.getBoundingClientRect(); let txt=''; try{ txt=f&&f.contentDocument? f.contentDocument.body.innerText.replace(/\\s+/g,' ').slice(0,200):'' }catch(e){} const lk=document.documentElement.classList.contains('nx-locked'); return {has:!!f, shown: !!f&&cs.visibility!=='hidden'&&cs.display!=='none'&&r.width>10&&!lk, locked:lk, open: !!(window.novaPurShell&&window.novaPurShell.isOpen()), txt};`);
const topBody = () => ev(`return document.body.innerText.replace(/\\s+/g,' ')`);

await page.goto(BASE + 'index.html#sale');
await page.waitForFunction(() => window.novaCatalog && window.novaCatalog.source === 'STOCK LIVE' && window.novaSales, null, { timeout: 30000 });
await sleep(1500);
console.log('STAMP', await ev(`return document.documentElement.getAttribute('data-nx-build')`));
await gotoTab('shift');
await page.locator('#novaShiftOpenBtn').click(); await sleep(700);
await page.locator('#nsoWho').fill('منى علي'); await page.locator('#nxShdAmt').fill('100'); await page.locator('#nxShOpenDlg .go').click(); await sleep(1500);
K(0, 'shift 1 opened (cashier منى علي, float 100)', (await lsj('nova-rx-shift-v1'))?.cashier === 'منى علي');

/* ================= item 1: Orders is its own door ================= */
const orders = async () => { await page.locator('#novaPurchasesNav').first().click(); await sleep(1800); };
await gotoTab('sale');
await orders();
let up = await approvalUp(), fi = await frameInfo(), tb = await topBody();
K(1, 'pressing «الطلبيات» with no approval asks for the approval; the Orders window is not open', up && !fi.open, { up, fi });
K(1, '… and nothing of Orders is readable behind the approval (no frame content, no «النواقص» / «أرخص مورد» / «جهّز طلبية» text)', !fi.shown && !/النواقص|أرخص مورد|جهّز طلبية/.test(tb), { fi, tb: tb.slice(0, 200) });
await shot('1-orders-asks');
const aTitle = await txtOf('#novaSaleApproval');
K(1, 'the window names ITS OWN scope (الطلبيات) — not the shift or the accounts', /الطلبيات/.test(aTitle || ''), aTitle);
await page.keyboard.press('Escape'); await sleep(800);
await page.locator('#novaSaleApproval [data-sa-cancel]').click({ timeout: 800 }).catch(() => {}); await sleep(500);
fi = await frameInfo();
K(1, 'refusing leaves you on the sale screen with Orders closed', !fi.open && (await ev(`return document.body.dataset.activePage`)) === 'sale', fi);

/* a shift approval does not open Orders */
await gotoTab('shift');
await page.locator('#nxShiftUnlock button, .nx-su button').first().click().catch(() => {}); await sleep(700);
if (await approvalUp()) await approve('هاني فتحي', null);
const ss1 = await ev(`const s=window.__nxK.sess(); return s.scope+':'+s.open`);
K(1, 'the shift approval is running (control)', /^shift:true/.test(ss1), ss1);
await orders();
up = await approvalUp(); fi = await frameInfo(); tb = await topBody();
K(1, 'with the SHIFT approval running, Orders still asks its own approval and shows nothing', up && !fi.open && !fi.shown && !/النواقص|أرخص مورد|جهّز طلبية/.test(tb), { up, fi });
await page.keyboard.press('Escape'); await sleep(700); if (await approvalUp()) await page.locator('#novaSaleApproval [data-sa-cancel]').click().catch(() => {}); await sleep(500);

/* an accounts approval does not open Orders */
await gotoTab('reports'); await sleep(900);
if (await approvalUp()) await approve('هاني فتحي', null);
const ss2 = await ev(`const s=window.__nxK.sess(); return s.scope+':'+s.open`);
K(1, 'the accounts approval is running (control)', /^reports:true/.test(ss2), ss2);
await orders();
up = await approvalUp(); fi = await frameInfo(); tb = await topBody();
K(1, 'with the ACCOUNTS approval running, Orders still asks its own approval and shows nothing', up && !fi.open && !fi.shown && !/النواقص|أرخص مورد|جهّز طلبية/.test(tb), { up, fi });
await page.keyboard.press('Escape'); await sleep(700); if (await approvalUp()) await page.locator('#novaSaleApproval [data-sa-cancel]').click().catch(() => {}); await sleep(500);

/* the deep link (?pur=needs) goes through the same door: it asks, shows nothing, and opens only after the approval */
await page.goto(BASE + 'index.html?pur=needs'); await sleep(4500);
up = await approvalUp(); fi = await frameInfo(); tb = await topBody();
K(1, 'the deep link ?pur=needs asks the Orders approval and shows nothing before it', up && !fi.shown && !/النواقص|أرخص مورد|جهّز طلبية/.test(tb), { up, fi });
await shot('1-deeplink-asks');
if (up) await approve('هاني فتحي', null); await sleep(2500);
fi = await frameInfo();
K(1, 'after the Orders approval the window opens and shows its content', fi.open && fi.shown && /النواقص|طلب/.test(fi.txt), fi);
await shot('1-orders-open');
await ev(`window.novaPurShell.close(); return 1`); await sleep(500);

/* the page opened on its own (a new tab / a phone / a bookmark) shows no data at all */
const sa = await ctx.newPage();
for (const u of ['purchases.html?lock=1', 'purchases.html?standalone=1&lock=1#needs', 'purchases?lock=1#receive']) {
  await sa.goto(BASE + u); await sa.waitForTimeout(3500);
  const r = await sa.evaluate(() => { const lk = document.getElementById('purLock'); const vis = [...document.body.children].filter(e => e.id !== 'purLock' && e.tagName !== 'SCRIPT' && e.getClientRects().length && getComputedStyle(e).display !== 'none').map(e => e.id || e.className); return { lock: !!lk && lk.getClientRects().length > 0, vis, txt: document.body.innerText.replace(/\s+/g, ' ').slice(0, 400) }; });
  K(1, `standalone ${u}: only the lock card is visible (no stock quantities, supplier prices or drafts)`, r.lock && r.vis.length === 0 && /الطلبيات مقفولة/.test(r.txt) && !/النواقص|أرخص مورد|جهّز طلبية|خلصانين|تحت الحد|علبة/.test(r.txt), r);
  if (u === 'purchases.html?lock=1') await sa.screenshot({ path: SHOTS ? `${SHOTS}/r215-1-standalone-${W}.png` : undefined }).catch(() => {});
}
await sa.setViewportSize({ width: 700, height: 800 }); await sa.goto(BASE + 'purchases.html?lock=1'); await sa.waitForTimeout(1500);
const nar = await sa.evaluate(() => { const g = document.getElementById('purLockGo'), n = document.getElementById('purLockNarrow'); return { go: g && getComputedStyle(g).display, note: n && getComputedStyle(n).display }; });
K(1, 'on a narrow screen (<801) the lock card shows the «wider screen» note and no dead link', nar.go === 'none' && nar.note !== 'none', nar);
await sa.close();

/* ================= item 2 / 3: the closed-shift card ================= */
await page.goto(BASE + 'index.html#sale'); await sleep(2500);
await gotoTab('shift'); await sleep(800);
const blindClose = async (count, note) => { if (note) await page.locator('#novaShiftNote').fill(note); await page.locator('#novaShiftCount').fill(String(count)); await sleep(300); await page.locator('#novaShiftDo').click(); await sleep(700); await page.locator('#nxShConfirm [data-ok]').click(); await sleep(1800); };
const cardState = () => ev(`const q=s=>{const e=document.querySelector(s); return !!e&&e.getClientRects().length>0&&getComputedStyle(e).visibility!=='hidden'}; return {ap:q('#nxShSumAp'), reopen:q('#nxShReopen'), print:q('#nxShPrintRep')||q('#novaShiftPrintAfter'), openNew:q('#nxShOpenNewS')||q('#novaShiftOpenNew'), blind:document.documentElement.classList.contains('nx-blind'), sess:window.__nxK.sess().scope+':'+window.__nxK.sess().open}`);
const away = async () => { await gotoTab('sale'); await gotoTab('shift'); await sleep(1200); };
await blindClose(100, '');                            /* shift 1: no difference */
let cs = await cardState();
K(2, 'just after the close the card has its approval, reopen, open-new and print buttons (control)', cs.ap && cs.reopen && cs.print && cs.openNew && cs.blind, cs);
await away(); cs = await cardState();
K(2, 'after leaving the screen and coming back the card KEEPS the approval, reopen, open-new and print buttons', cs.ap && cs.reopen && cs.print && cs.openNew && cs.blind, cs);
await shot('2-card-after-nav');
await away(); await sleep(600);
await page.locator('#nxShSumAp').click(); await sleep(700); await approve('هاني فتحي', null); await sleep(1500);
cs = await cardState();
K(2, 'once the approval is running the «اعتماد صاحب / مدير» button is GONE at once (no reload) and the numbers show', !cs.ap && !cs.blind && cs.print && cs.reopen && /المتوقع\s*100\.00/.test((await txtOf('#novaShiftSummary')) || ''), { cs, t: (await txtOf('#novaShiftSummary') || '').slice(0, 300) });
await away(); cs = await cardState();
K(2, 'after leaving and coming back with the approval running the button stays gone and the other buttons stay', !cs.ap && !cs.blind && cs.print && cs.reopen && cs.openNew, cs);
await ev(`window.__nxK.lock('shift'); return 1`); await sleep(1500); /* the same call the «قفل الاعتماد» pill button makes (the pill is not drawn on the shift screen) */
cs = await cardState();
K(2, 'when the approval is locked («قفل الاعتماد») the button is back at once and the numbers are hidden again', cs.ap && cs.blind && !/المتوقع\s*100\.00/.test((await txtOf('#novaShiftSummary')) || ''), cs);

/* ---- item 3: shift 2 closes with a difference: the print reason is fully readable ---- */
await page.locator('#nxShOpenNewS, #novaShiftOpenNew').locator('visible=true').first().click(); await sleep(700);
await page.locator('#nsoWho').fill('منى علي'); await page.locator('#nxShdAmt').fill('100'); await page.locator('#nxShOpenDlg .go').click(); await sleep(1600);
if (await approvalUp()) await approve('هاني فتحي', 'فرق بسيط'); await sleep(800);
await blindClose(130, 'ملاحظة ٢');
const geo = () => ev(`const R=e=>{if(!e)return null;const r=e.getBoundingClientRect();return [Math.round(r.left),Math.round(r.top),Math.round(r.right),Math.round(r.bottom)]}; const foot=document.getElementById('nxEnd'); const t=document.getElementById('nxShToasts'); const tr=t&&t.children.length?R(t):null; const w=document.getElementById('nxShPrW'); const b=document.getElementById('novaShiftPrintAfter')||document.getElementById('nxShPrintRep'); return {vh:innerHeight, btn:R(b), why:R(w), foot:R(foot), toast:tr, clipped: w? w.scrollWidth>w.clientWidth+1:null, text: w&&w.textContent}`);
const inter = (a, b) => a && b && a[0] < b[2] && a[2] > b[0] && a[1] < b[3] && a[3] > b[1];
const checkGeo = async (label) => {
  await sleep(1500); const g = await geo(), sw = await seen('#nxShPrW'), sb = await seen('#novaShiftPrintAfter, #nxShPrintRep'); M('geometry ' + label, { g, sw, sb });
  const okIn = g.why && g.why[1] >= 0 && g.why[3] <= g.vh && g.why[0] >= 0 && g.why[2] <= W;
  K(3, `(${label}) the print-block reason is fully inside the window, above the foot bar, nothing on top of it`, !!g.why && okIn && !inter(g.why, g.foot) && !inter(g.why, g.toast) && !inter(g.why, g.btn) && sw.ok && !g.clipped && sb.ok, { g, sw, sb });
  K(3, `(${label}) the reason names what is missing, in full`, /بعد اعتماد صاحب \/ مدير وكتابة سبب الفرق/.test(g.text || ''), g.text);
};
await checkGeo('just closed'); await shot('3-reason-just-closed');
await away(); await checkGeo('after leaving and coming back'); await shot('3-reason-after-nav');
/* finish shift 2's closing (approval + reason) */
await page.locator('#nxShSumAp').click(); await sleep(700); await approve('هاني فتحي', null); await sleep(1500);
if (await page.locator('#nxShFin').isVisible().catch(() => false)) { await page.locator('#nxShFinWhy').fill('فكة زيادة من الدرج'); await page.locator('#nxShFin [data-ok]').click(); await sleep(1500); }
await ev(`window.__nxK.lock(); return 1`); await sleep(800);

/* ================= item 4: shift 3 → the accounts number adds up in front of the owner ================= */
await page.locator('#nxShOpenNewS, #novaShiftOpenNew').locator('visible=true').first().click(); await sleep(700);
await page.locator('#nsoWho').fill('سلمى خالد'); await page.locator('#nxShdAmt').fill('130'); await page.locator('#nxShOpenDlg .go').click(); await sleep(1600);
if (await approvalUp()) await approve('هاني فتحي', 'فرق'); await sleep(800);
await blindClose(90, '');
await page.locator('#nxShSumAp').click(); await sleep(700); await approve('هاني فتحي', null); await sleep(1500);
if (await page.locator('#nxShFin').isVisible().catch(() => false)) { await page.locator('#nxShFinWhy').fill('ناقص من الدرج'); await page.locator('#nxShFin [data-ok]').click(); await sleep(1500); }
const cls = (await lsj('nova-rx-shift-closings-v1')) || [];
M('closings today', cls.map(c => ({ c: c.cashier, counted: c.counted, expected: c.expected, diff: c.diff })));
await ev(`window.__nxK.lock(); return 1`); await sleep(600);
await gotoTab('reports'); await sleep(900); if (await approvalUp()) await approve('هاني فتحي', null); await sleep(2200);
const row = await ev(`const r=[...document.querySelectorAll('#novaRepActs .rep-act')].find(e=>/فرق تقفيل الوردية النهارده/.test(e.textContent)); if(!r) return null; const d=r.querySelector('[data-sdd]'); return {head:r.querySelector('.rep-act-t').firstChild.textContent, det:d&&d.textContent, full:r.innerText.replace(/\\s+/g,' ')}`);
M('accounts row', row);
const num = s => Number(String(s).replace(/[−–]/g, '-').replace(/[,+\s]/g, '').replace(/ج\.م/, ''));
const items = row && row.det ? [...row.det.matchAll(/([+−-]?[\d,]+\.\d\d) ج\.م/g)].map(m => num(m[1])) : [];
const sumDet = items.slice(0, cls.length).reduce((a, b) => a + b, 0);
const trueNet = cls.reduce((a, c) => a + (Number(c.diff) || 0), 0);
K(4, 'the accounts summary row exists and says «صافي» with its sign and the number of closings', !!row && /صافي\s*[+−]/.test(row.head) && new RegExp('من ' + cls.length + ' تقفيل').test(row.head), row);
K(4, 'the row lists every closing of today with its own signed difference (cashier, time, amount)', !!row && /منى علي/.test(row.det || '') && /سلمى خالد/.test(row.det || '') && items.length >= cls.length, row);
K(4, 'the listed differences add up to the net shown', !!row && Math.abs(sumDet - trueNet) < 0.01 && Math.abs(num((row.head.match(/صافي\s*([+−][\d,]+\.\d\d)/) || [])[1]) - trueNet) < 0.01, { sumDet, trueNet, head: row && row.head });
K(4, 'the shown net equals counted − expected over the real closings (source = the closing records)', Math.abs(cls.reduce((a, c) => a + (Number(c.counted) - Number(c.expected)), 0) - trueNet) < 0.01, cls);
await ev(`document.querySelector('#novaRepActs [data-sdd]').scrollIntoView({block:'center'}); return 1`); await sleep(500);
const rowRect = await seen('#novaRepActs .rep-act [data-sdd]');
await shot('4-accounts-row');
K(4, 'the explanation line is readable (visible, not covered, 14px+)', rowRect.ok && (await ev(`return parseFloat(getComputedStyle(document.querySelector('#novaRepActs [data-sdd]')).fontSize)`)) >= 14, rowRect);

console.log('console/page errors:', JSON.stringify(errors));
console.log(fails ? `FAILS ${fails} (passes ${passes})` : `ALL PASS ${passes}`);
await browser.close();
process.exit(fails || errors.length ? 1 : 0);
