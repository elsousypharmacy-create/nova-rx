// R216 acceptance (shift screen, pharmacy owner member 2 of 4): only this round, real mouse, at 1366x768 and 1920x959 (item 3 also on a phone: FB_W=390 FB_H=844).
// Run: NOVA_URL=http://127.0.0.1:8767/ FB_W=1920 FB_H=959 node tests/ux/owner-r216-shift.mjs
// The server must map /purchases -> purchases.html like the Worker does (tools/delivery-dev-server.mjs does; python's http.server does not).
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
const req = createRequire(import.meta.url); let pw; try { pw = req('@playwright/test'); } catch { pw = req('playwright'); }
const BASE = (process.env.NOVA_URL || 'http://127.0.0.1:8767/').replace(/\/?$/, '/');
const snap = JSON.parse(readFileSync(new URL('../../data/emergency-stock.json', import.meta.url), 'utf8'));
const W = +(process.env.FB_W || 1920), H = +(process.env.FB_H || 959), SHOTS = process.env.SHOTS || '';
const browser = await pw.chromium.launch({ executablePath: process.env.CHROME_PATH || undefined, args: ['--no-sandbox'] });
const ctx = await browser.newContext({ viewport: { width: W, height: H }, isMobile: W < 801, hasTouch: W < 801, locale: 'ar-EG', serviceWorkers: 'block' });
await ctx.route('**/*', r => { const u = r.request().url(); return u.startsWith(BASE.slice(0, -1)) || u.startsWith('data:') || u.startsWith('blob:') ? r.continue() : r.abort(); });
const page = await ctx.newPage(); const errors = []; page.on('pageerror', e => errors.push(String(e.message || e)));
await ctx.route('**/emergency/stock.json', r => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(snap) }));
await page.addInitScript(() => { try { if (!sessionStorage.getItem('s')) { localStorage.clear(); sessionStorage.setItem('s', '1'); } localStorage.setItem('nova-rx-language', 'ar'); localStorage.setItem('nova-ux1212', 'on'); localStorage.setItem('nova-fullscreen', 'off'); } catch {} window.print = () => {}; window.NOVA_STOCK_PROBE = true; });
const sleep = ms => page.waitForTimeout(ms);
const ev = (body, arg) => page.evaluate(new Function('arg', body), arg);
let fails = 0, passes = 0;
const K = (item, name, ok, d = '') => { if (ok) passes++; else fails++; console.log((ok ? 'PASS ' : 'FAIL ') + `[item ${item}] ` + name + (ok || !d ? '' : '  ' + String(typeof d === 'string' ? d : JSON.stringify(d)).slice(0, 800))); };
const M = (k, v) => console.log('  MEASURED ' + k + ': ' + (typeof v === 'string' ? v : JSON.stringify(v)));
const shot = async n => { if (SHOTS) await page.screenshot({ path: `${SHOTS}/r216-${n}-${W}.png` }); };
const txtOf = sel => ev(`const e=document.querySelector(arg); return e? e.innerText.replace(/\\s+/g,' ').trim() : null;`, sel);
const approvalUp = () => page.locator('#novaSaleApproval').isVisible().catch(() => false);
const approve = async (who, why) => { await page.locator('#novaSaUser').waitFor({ timeout: 5000 }); await page.locator('#novaSaUser').fill(who); if (why != null && await page.locator('#novaSaWhy').count()) await page.locator('#novaSaWhy').fill(why); await page.locator('#novaSaleApproval [data-sa-ok]').click(); await sleep(1000); };
const lsj = k => ev(`try { return JSON.parse(localStorage.getItem(arg)); } catch (e) { return null; }`, k);
const gotoTab = async p => { await page.locator(`.nova-tab[data-page="${p}"], [data-page="${p}"]`).first().click(); await sleep(1100); };
/* what the eye sees of an element: it is laid out, not hidden, and the element on top at its centre is itself (nothing covers it) */
const seen = sel => ev(`const e=document.querySelector(arg); if(!e||!e.getClientRects().length) return {ok:false,why:'absent'}; const cs=getComputedStyle(e); const r=e.getBoundingClientRect(); if(cs.visibility==='hidden'||cs.display==='none'||r.width<2||r.height<2) return {ok:false,why:'hidden'}; const x=r.left+r.width/2,y=r.top+r.height/2; const t=document.elementFromPoint(x,y); return {ok: !!t&&(t===e||e.contains(t)), why: t&&(t.id||t.className)||'none', r:[Math.round(r.left),Math.round(r.top),Math.round(r.right),Math.round(r.bottom)]};`, sel);
const frameInfo = () => ev(`const f=document.getElementById('novaPurFrame'); const cs=f&&getComputedStyle(f); const r=f&&f.getBoundingClientRect(); let txt=''; try{ txt=f&&f.contentDocument? f.contentDocument.body.innerText.replace(/\\s+/g,' ').slice(0,200):'' }catch(e){} const lk=document.documentElement.classList.contains('nx-locked'); return {has:!!f, shown: !!f&&cs.visibility!=='hidden'&&cs.display!=='none'&&r.width>10&&!lk, locked:lk, open: !!(window.novaPurShell&&window.novaPurShell.isOpen()), txt};`);
const topBody = () => ev(`return document.body.innerText.replace(/\\s+/g,' ')`);
console.log('STAMP', await ev(`return document.documentElement.getAttribute('data-nx-build')`));
const PHONE = W < 801;
const DATA = /النواقص|أرخص مورد|جهّز طلبية|خلصانين|تحت الحد|سعر الشراء/;
const tapNav = async p => { if (PHONE) { await page.locator(`[data-bnav="${p}"]`).first().click(); await sleep(1200); } else await gotoTab(p); };
const openShiftFirst = async () => {
  await tapNav('shift');
  await page.locator('#nxShOpenNewS, #novaShiftOpenBtn').first().click(); await sleep(700);
  await page.locator('#nsoWho').fill('منى علي'); await page.locator('#nxShdAmt').fill('100'); await page.locator('#nxShOpenDlg .go').click(); await sleep(1500);
  if (await approvalUp()) { await approve('هاني فتحي', 'تسليم الدرج'); await sleep(1500); }
};
/* what a person (and an accessibility tree) meets: laid out, not hidden */
const COUNT = `
const acc = e => e.getClientRects().length > 0 && getComputedStyle(e).visibility !== 'hidden' && getComputedStyle(e).display !== 'none' && !e.hidden && e.getAttribute('aria-hidden') !== 'true' && !e.closest('[hidden],[aria-hidden=true]');
const name = e => (e.textContent || '').replace(/\\s+/g, ' ').trim() || e.getAttribute('aria-label') || '';
const btns = [...document.querySelectorAll('button,[role=button],a.btn')];
const prn = btns.filter(e => /طباعة تقرير الوردية|Print the shift report/.test(e.textContent) || /^(novaShiftPrintAfter|nxShPrintRep)$/.test(e.id) || e.hasAttribute('data-nx-print'));
const opn = btns.filter(e => /افتح وردية جديدة|Open (a )?new shift/i.test(e.textContent));
const sm = document.getElementById('novaShiftSummary');
return { printAcc: prn.filter(acc).length, printDom: document.querySelectorAll('[data-nx-print],#novaShiftPrintAfter,#nxShPrintRep').length, printIds: prn.map(e => e.id + (acc(e) ? '+' : '-')).join(','), unnamed: sm ? [...sm.querySelectorAll('button,[role=button]')].filter(e => acc(e) && !name(e)).length : 0, sumBtns: sm ? [...sm.querySelectorAll('button')].filter(acc).length : 0, openAcc: opn.filter(acc).length, openDom: document.querySelectorAll('#nxShOpenNewS,#nxShBigOpen,#novaShiftOpenNew').length, openIds: opn.map(e => e.id + (acc(e) ? '+' : '-')).join(','), openInCard: opn.filter(acc).every(e => sm && sm.contains(e)), prnDisabled: prn.filter(acc).every(e => e.disabled) };`;
const cnt = () => ev(COUNT);
const blindClose = async (count, note) => { if (note) await page.locator('#novaShiftNote').fill(note); await page.locator('#novaShiftCount').fill(String(count)); await sleep(300); await page.locator('#novaShiftDo').click(); await sleep(700); await page.locator('#nxShConfirm [data-ok]').click(); await sleep(1800); };
const away = async () => { await tapNav('sale'); await tapNav('shift'); await sleep(1300); };

if (!PHONE) {
  await page.goto(BASE + 'index.html#sale');
  await page.waitForFunction(() => window.novaCatalog && window.novaCatalog.source === 'STOCK LIVE' && window.novaSales, null, { timeout: 30000 });
  await sleep(1500);
  console.log('STAMP', await ev(`return document.documentElement.getAttribute('data-nx-build')`));
  await openShiftFirst();
  K(0, 'shift 1 opened', (await lsj('nova-rx-shift-v1'))?.cashier === 'منى علي');

  /* ================= items 1 + 2: ONE print button, ONE «افتح وردية جديدة», in every state ================= */
  await blindClose(100, '');
  const one = (state, c) => { K(1, `${state}: exactly ONE «طباعة تقرير الوردية» button (visible ${c.printAcc}, in the page ${c.printDom}) and no unnamed button on the card (${c.unnamed})`, c.printAcc === 1 && c.printDom === 1 && c.unnamed === 0, c); K(2, `${state}: exactly ONE «افتح وردية جديدة» (visible ${c.openAcc}) and it is the card's own`, c.openAcc === 1 && c.openInCard, c); };
  let c = await cnt(); one('just closed (blind)', c);
  M('card buttons just closed', c);
  /* disabled for real, reason beside it */
  const pbtn = '#novaShiftPrintAfter';
  const dis = await ev(`const b=document.querySelector('${pbtn}'); const w=document.getElementById('nxShPrW'); return {disabled:b.disabled, aria:b.getAttribute('aria-disabled'), reason:w&&w.innerText.trim(), rb:b.getBoundingClientRect().toJSON()}`);
  K(1, 'before the approval the print button is really disabled (not just styled) and the full reason sits beside it', dis.disabled && /اعتماد صاحب/.test(dis.reason || ''), dis);
  await ev(`document.querySelector('${pbtn}').scrollIntoView({block:'center'}); return 1`); await sleep(500);
  const bb = await ev(`const r=document.querySelector('${pbtn}').getBoundingClientRect(); return {x:r.x+r.width/2, y:r.y+r.height/2}`);
  await page.mouse.click(bb.x, bb.y); await sleep(1200);
  K(1, 'a real mouse press on the disabled print button does nothing: no approval window, no report window', !(await approvalUp()) && !(await ev(`return !!document.getElementById('novaDayReportModal')`)), { ap: await approvalUp() });
  const sw = await seen('#nxShPrW');
  K(1, 'the reason is fully visible (not covered, not clipped)', sw.ok, sw);
  await shot('1-disabled');
  for (let i = 0; i < 8; i++) { await away(); c = await cnt(); if (!(c.printAcc === 1 && c.printDom === 1 && c.unnamed === 0 && c.openAcc === 1)) break; }
  one('after 8 round trips sale↔shift (blind)', c);
  await sleep(7000); c = await cnt(); one('after 7 idle seconds', c);
  await ev(`window.__nxK.lock('shift'); return 1`); await sleep(2500); c = await cnt(); one('after an approval was locked', c);
  await page.locator('#nxShSumAp').click(); await sleep(700); await approve('هاني فتحي', null); await sleep(1800);
  c = await cnt(); one('after the approval', c);
  const en = await ev(`const b=document.querySelector('${pbtn}'); return {disabled:b.disabled, reasonGone:!document.getElementById('nxShPrW')}`);
  K(1, 'after the approval the SAME single button is enabled and the reason is gone', !en.disabled && en.reasonGone, en);
  for (let i = 0; i < 6; i++) { await away(); }
  c = await cnt(); one('after 6 more round trips with the approval running', c);
  await ev(`document.querySelector('${pbtn}').scrollIntoView({block:'center'}); return 1`); await sleep(400);
  const bb2 = await ev(`const r=document.querySelector('${pbtn}').getBoundingClientRect(); return {x:r.x+r.width/2, y:r.y+r.height/2}`);
  await page.mouse.click(bb2.x, bb2.y); await sleep(2500);
  K(1, 'after the approval the one button really prints (the report window opens)', await ev(`return !!document.getElementById('novaDayReportModal')`), { modal: await ev(`return !!document.getElementById('novaDayReportModal')`) });
  await shot('1-report');
  await page.keyboard.press('Escape'); await sleep(500); await ev(`const m=document.getElementById('novaDayReportModal'); if(m){const x=m.querySelector('[data-close],button'); if(x) x.click();} return 1`); await sleep(600);
  await page.reload(); await sleep(3000); await tapNav('shift'); await sleep(2500); c = await cnt(); one('after a page reload', c);
  for (let i = 0; i < 5; i++) await away();
  c = await cnt(); one('after a reload and 5 more round trips', c);
  await sleep(9000); c = await cnt(); one('after a reload, 5 round trips and 9 idle seconds (no growth over time)', c);
  await shot('2-card');
  /* the one «افتح وردية جديدة» works, then a second closing, again one of each */
  await page.locator('#nxShOpenNewS').click(); await sleep(800);
  K(2, 'the single «افتح وردية جديدة» opens the open-shift window', await ev(`return !!document.getElementById('nxShOpenDlg')`));
  await page.locator('#nsoWho').fill('سلمى خالد'); await page.locator('#nxShdAmt').fill('100'); await page.locator('#nxShOpenDlg .go').click(); await sleep(1800);
  if (await approvalUp()) { await approve('هاني فتحي', 'تسليم الدرج'); await sleep(1500); }
  K(0, 'shift 2 opened', (await lsj('nova-rx-shift-v1'))?.cashier === 'سلمى خالد', await lsj('nova-rx-shift-v1'));
  await away(); await blindClose(100, ''); c = await cnt(); one('second closing, just closed', c);
  for (let i = 0; i < 4; i++) await away();
  c = await cnt(); one('second closing after 4 round trips', c);
  await page.locator('#novaShiftPrintAfter').count(); await shot('2-card-second');

  /* ================= decisions: Ctrl+Z never takes an approved expense back, from any screen ================= */
  await page.locator('#nxShOpenNewS').click(); await sleep(800);
  await page.locator('#nsoWho').fill('منى علي'); await page.locator('#nxShdAmt').fill('100'); await page.locator('#nxShOpenDlg .go').click(); await sleep(1800);
  if (await approvalUp()) { await approve('هاني فتحي', 'تسليم الدرج'); await sleep(1500); }
  const outs0 = await ev(`return (window.novaCashOut&&window.novaCashOut.list?window.novaCashOut.list():[]).length`);
  const addExp = async (amt, why) => { await page.locator('#novaShiftExpGo').click(); await sleep(500); await page.locator('#nxShExpAmt').fill(String(amt)); await page.locator('#nxShExpWhy').fill(why); await page.locator('#nxShExpGo').click(); await sleep(700); await approve('هاني فتحي', null); await sleep(900); };
  await addExp(20, 'سكر وشاي للمحل');
  const outs1 = await ev(`return (window.novaCashOut&&window.novaCashOut.list?window.novaCashOut.list():[]).length`);
  const undoBtns = await ev(`return [...document.querySelectorAll('button,[role=button]')].filter(b=>b.offsetParent&&/^تراجع|^Undo/.test(b.textContent.trim())).map(b=>b.textContent.trim().slice(0,40))`);
  for (const t of ['shift', 'sale', 'shift']) { await page.keyboard.press('Control+z'); await sleep(700); await gotoTab(t); await sleep(600); }
  const outs2 = await ev(`return (window.novaCashOut&&window.novaCashOut.list?window.novaCashOut.list():[]).length`);
  K('C', 'an approved drawer expense shows no plain undo button (only the approved+reasoned «إلغاء المصروف»)', outs1 === outs0 + 1 && undoBtns.length === 0, { outs0, outs1, undoBtns });
  K('C', 'Ctrl+Z (pressed on the shift and the sale screens) does NOT take the approved expense back', outs2 === outs1 && !(await approvalUp()), { outs1, outs2 });
  await shot('C-accounts-expense');
  /* the activity log hides the note + reason of a blind closing until the approval */
  await gotoTab('shift'); await sleep(900);
  await ev(`window.__nxK.lock(); return 1`); await sleep(1200);
  await page.locator('#novaShiftNote').fill('ملاحظة سرية للتقفيل'); await page.locator('#novaShiftCount').fill('70'); await sleep(300); await page.locator('#novaShiftDo').click(); await sleep(700);
  if (await page.locator('#nxShConfirm #nxShWhy, #nxShConfirm textarea').count()) await page.locator('#nxShConfirm #nxShWhy, #nxShConfirm textarea').first().fill('سبب سري للفرق');
  await sleep(300); await page.locator('#nxShConfirm [data-ok]').click(); await sleep(2000);
  await gotoTab('reports'); await sleep(900); if (await approvalUp()) await approve('هاني فتحي', null); await sleep(1000);
  await ev('const b=[...document.querySelectorAll("#novaPageView button")].find(x=>/الفواتير والمرتجعات/.test(x.innerText)); if(b) b.click(); return 1'); await sleep(1200); if (await approvalUp()) await approve('هاني فتحي', null); await sleep(900);
  await page.locator('#nxActLogBtn').first().waitFor({ timeout: 5000 }).catch(() => {}); M('log button', await ev(`const b=document.getElementById('nxActLogBtn'); return !!b && b.getClientRects().length>0`));
  await ev(`const b=document.getElementById('nxActLogBtn'); if(b) b.click(); return !!b`); await sleep(900);
  const alTxt = await ev(`const e=document.getElementById('nxActLog'); return e? e.innerText.replace(/\\s+/g,' ') : null`);
  M('activity log (blind)', (alTxt || '').slice(0, 400));
  K('C', 'activity log while blind: the closing row does not show its note, its reason or the expected cash', alTxt && /تقفيل|Shift closed/.test(alTxt) && !/ملاحظة سرية|سبب سري|المتوقع\s*\d/.test(alTxt) && /مخفيين/.test(alTxt), (alTxt || '').slice(0, 500));
  await shot('C-log');
  await page.keyboard.press('Escape'); await sleep(400);
}

/* ================= item 3: Orders opens by ITS OWN approval at every width (the phone included) ================= */
if (!PHONE) { await page.goto(BASE + 'index.html#sale'); await page.waitForFunction(() => window.novaCatalog && window.novaCatalog.source === 'STOCK LIVE' && window.novaSales, null, { timeout: 30000 }); await sleep(2500);
  if (!(await ev(`return document.querySelector('[data-page="shift"]').dataset.shift === 'open'`))) { await page.evaluate(() => { const d = document.getElementById('nxShiftLock'); if (d && d.close) d.close(); }); await openShiftFirst(); await tapNav('sale'); await sleep(800); } }
if (PHONE) {
  await page.goto(BASE + 'index.html#sale');
  await page.waitForFunction(() => window.novaCatalog && window.novaCatalog.source === 'STOCK LIVE' && window.novaSales, null, { timeout: 30000 });
  await sleep(1500);
  console.log('STAMP', await ev(`return document.documentElement.getAttribute('data-nx-build')`));
  await openShiftFirst(); await tapNav('sale');
}
const ordersTap = async () => { if (PHONE) await page.locator('[data-bnav="purchases"]').first().click(); else await page.locator('#novaPurchasesNav').first().click(); await sleep(2000); };
M('before orders tap', await ev(`const s=JSON.parse(localStorage.getItem('nova-rx-shift-v1')||'null'); return JSON.stringify({shift: s&&{c:s.cashier,o:s.open}, page: document.body.dataset.activePage, cls: document.documentElement.className, dlg: !!document.querySelector('#nxActLog,#novaSaleApproval')})`));
await ordersTap();
let fi = await frameInfo(), tb = await topBody();
K(3, `${W}px: pressing «الطلبيات» asks the Orders approval; the Orders window is closed and nothing of it is readable`, (await approvalUp()) && !fi.open && !fi.shown && !fi.txt, { up: await approvalUp(), fi, hit: (tb.match(DATA) || [])[0], ctx: tb.slice(Math.max(0, tb.search(DATA) - 40), tb.search(DATA) + 60) });
await shot('3-ask');
const at = await txtOf('#novaSaleApproval');
K(3, `${W}px: the window names ITS OWN scope (الطلبيات)`, /الطلبيات/.test(at || ''), at);
await page.locator('#novaSaleApproval [data-sa-cancel]').click().catch(() => {}); await sleep(900);
fi = await frameInfo();
K(3, `${W}px: refusing leaves Orders closed`, !fi.open && !(await approvalUp()), fi);
/* the page opened on its own: a lock card with a visible approval button, nothing else */
const sa = await ctx.newPage();
await sa.goto(BASE + 'purchases.html?lock=1'); await sa.waitForTimeout(3000);
const lk = await sa.evaluate(() => { const g = document.getElementById('purLockGo'); const r = g && g.getBoundingClientRect(); const vis = [...document.body.children].filter(e => e.id !== 'purLock' && e.tagName !== 'SCRIPT' && e.getClientRects().length && getComputedStyle(e).display !== 'none').length; return { go: !!g && getComputedStyle(g).display !== 'none', w: r && Math.round(r.width), h: r && Math.round(r.height), inView: r && r.top >= 0 && r.bottom <= innerHeight && r.left >= 0 && r.right <= innerWidth, txt: g && g.textContent.trim(), others: vis, note: !!document.getElementById('purLockNarrow'), body: document.body.innerText.replace(/\s+/g, ' ').slice(0, 260) }; });
K(3, `${W}px: the standalone page shows ONLY a lock card with a visible approval button (≥44px high, inside the screen)`, lk.go && lk.h >= 44 && lk.inView && lk.others === 0 && !lk.note && !DATA.test(lk.body.replace(/مسودات الطلب|الكميات وأسعار الموردين/g, '')), lk);
if (SHOTS) await sa.screenshot({ path: `${SHOTS}/r216-3-lock-${W}.png` }).catch(() => {});
await sa.close();
/* the button leads to the approval: the same page session, no reload of data */
const sb = await ctx.newPage(); await sb.addInitScript(() => { try { localStorage.setItem('nova-rx-language', 'ar'); localStorage.setItem('nova-ux1212', 'on'); localStorage.setItem('nova-fullscreen', 'off'); } catch (e) {} });
await sb.goto(BASE + 'purchases.html?lock=1'); await sb.waitForTimeout(2500);
await sb.locator('#purLockGo').click(); await sb.waitForTimeout(6000);
const up2 = await sb.locator('#novaSaleApproval').isVisible().catch(() => false);
const bt2 = await sb.evaluate(() => document.body.innerText.replace(/\s+/g, ' '));
const fr2 = await sb.evaluate(() => { const f = document.getElementById('novaPurFrame'); return { open: document.documentElement.classList.contains('nova-pur-open'), vis: f ? getComputedStyle(f).visibility : null }; });
K(3, `${W}px: the lock card's button leads into the app and asks the Orders approval first (nothing of Orders shown)`, up2 && !fr2.open && !(await sb.evaluate(() => { const f = document.getElementById('novaPurFrame'); try { return !!(f && f.contentDocument && f.contentDocument.body.innerText.trim() && getComputedStyle(f).visibility !== 'hidden'); } catch (e) { return false; } })), { up2, fr2, path: sb.url(), hit: (bt2.match(DATA) || [])[0] });
if (SHOTS) await sb.screenshot({ path: `${SHOTS}/r216-3-lockgo-${W}.png` }).catch(() => {});
await sb.close();
/* approve in the main page: the window opens, shows its content */
await ordersTap(); if (await approvalUp()) await approve('هاني فتحي', null); await sleep(3500);
fi = await frameInfo();
K(3, `${W}px: after the Orders approval the window opens and shows its content`, fi.open && fi.shown && /النواقص|طلب/.test(fi.txt), fi);
await shot('3-open');
if (PHONE) {
  const back = await page.frameLocator('#novaPurFrame').locator('[data-shell-leave]').count();
  K(3, 'phone: the Orders window has a visible «البيع ←» way back', back === 1, back);
  await page.frameLocator('#novaPurFrame').locator('[data-shell-leave]').click(); await sleep(1500);
  K(3, 'phone: it leads back to the sale screen and Orders closes', !(await frameInfo()).open && (await ev(`return document.body.dataset.activePage`)) === 'sale', await frameInfo());
}
console.log(errors.length ? 'console/page errors: ' + JSON.stringify(errors) : 'console/page errors: []');
console.log(fails ? `FAILS ${fails} (passes ${passes})` : `ALL PASS ${passes}`);
await browser.close(); process.exit(fails ? 1 : 0);
