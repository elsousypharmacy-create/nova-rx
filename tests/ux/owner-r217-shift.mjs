// R217 acceptance (shift screen, pharmacy owner member 2 of 4): only this round, real mouse, at 1366x768, 1920x959 and a phone (FB_W=390 FB_H=844).
// Run: NOVA_URL=http://127.0.0.1:8767/ FB_W=1920 FB_H=959 node tests/ux/owner-r217-shift.mjs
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
const shot = async n => { if (SHOTS) await page.screenshot({ path: `${SHOTS}/r217-${n}-${W}.png` }); };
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
const toReports = async () => { if (PHONE) { const b = page.locator('[data-bnav="reports"]'); if (await b.count()) await b.first().click(); else await ev(`window.novaSwitchPage('reports'); return 1`); } else await gotoTab('reports'); await sleep(1000); if (await approvalUp()) await approve('هاني فتحي', null); await sleep(1000); };
const openExpenses = async () => { await ev(`window.novaTools.open('novaExpensesSection'); return 1`); await sleep(1500); };
const cashOuts = () => ev(`return (window.novaCashOut&&window.novaCashOut.list?window.novaCashOut.list():[]).length`);
const expCount = () => ev(`return window.novaExpenses.list().length`);
const OPENC = `const acc = e => e.getClientRects().length > 0 && getComputedStyle(e).visibility !== 'hidden' && getComputedStyle(e).display !== 'none' && !e.hidden && e.getAttribute('aria-hidden') !== 'true' && !e.closest('[hidden],[aria-hidden=true]'); const all = [...document.querySelectorAll('#nxShOpenNewS,#nxShBigOpen,#novaShiftOpenNew,#novaShiftOpenBtn')]; const txt = [...document.querySelectorAll('button,[role=button],a.btn')].filter(e => /افتح وردية جديدة|افتح الوردية/.test(e.textContent) && acc(e)); return { dom: all.length, ids: all.map(e => e.id).join(','), visible: txt.length };`;
const logText = async () => { await toReports(); await ev('const b=[...document.querySelectorAll("#novaPageView button")].find(x=>/الفواتير والمرتجعات/.test(x.innerText)); if(b) b.click(); return 1'); await sleep(1200); if (await approvalUp()) await approve('هاني فتحي', null); await sleep(800); await ev(`const b=document.getElementById('nxActLogBtn') || [...document.querySelectorAll('#novaPageView button')].find(x=>x.getClientRects().length&&/^سجل النشاط/.test(x.textContent.trim())); if(b) b.click(); return !!b`); await sleep(900); const t = await ev(`const e=document.getElementById('nxActLog'); return e? e.innerText.replace(/\\s+/g,' ') : null`); await page.keyboard.press('Escape'); await sleep(400); await ev(`const e=document.getElementById('nxActLog'); if(e){const x=e.querySelector('[data-al-x]'); if(x) x.click();} return 1`); return t; };

await page.goto(BASE + 'index.html#sale');
await page.waitForFunction(() => window.novaCatalog && window.novaCatalog.source === 'STOCK LIVE' && window.novaSales, null, { timeout: 30000 });
await sleep(1500);
console.log('STAMP', await ev(`return document.documentElement.getAttribute('data-nx-build')`));
await openShiftFirst();
K(0, 'shift 1 opened', (await lsj('nova-rx-shift-v1'))?.cashier === 'منى علي');
/* a drawer expense recorded + approved on the shift screen (paid from the drawer) */
await tapNav('shift');
await page.locator('#novaShiftExpGo').click(); await sleep(500); await page.locator('#nxShExpAmt').fill('20'); await page.locator('#nxShExpWhy').fill('سكر وشاي للمحل'); await page.locator('#nxShExpGo').click(); await sleep(700); await approve('هاني فتحي', null); await sleep(1200);
const co0 = await cashOuts();
K(0, 'a 20 EGP drawer expense was approved and paid', co0 >= 1 && (await lsj('nova-rx-drawer-exp-v1'))?.length === 1, { co0 });

/* ================= item 1: cancelling an approved / paid expense ================= */
await toReports(); await openExpenses();
const cancelBtn = page.locator('#novaExpensesSection [data-nsa-act="cancelexp"]').first();
K(1, 'the paid expense has its «إلغاء المصروف» button on the accounts screen', await cancelBtn.count() === 1);
await cancelBtn.scrollIntoViewIfNeeded(); await cancelBtn.click(); await sleep(800);
const dtxt = await ev(`const d=document.querySelector('#novaSupplierAccountsDialogHost'); return d? d.innerText.replace(/\\s+/g,' ') : ''`);
K(1, 'before the confirm the dialog shows the amount that goes back to the drawer (الراجع للدرج: 20)', /الراجع للدرج/.test(dtxt) && /20/.test(dtxt), dtxt.slice(0, 300));
const yes = page.locator('[data-nsa-cancel-yes]'), why = page.locator('#nsaCxWhy');
K(1, 'a written reason is required: the confirm is really disabled while the reason is empty and the message says why', (await yes.isDisabled()) && /اكتب سبب الإلغاء/.test(await txtOf('#nsaCxMsg')), await txtOf('#nsaCxMsg'));
await shot('1-dialog-empty');
await why.fill('   '); await sleep(300);
K(1, 'a reason of spaces only still keeps the confirm disabled', await yes.isDisabled());
await yes.click({ force: true, timeout: 2000 }).catch(() => {}); await sleep(900);
K(1, 'a real press on the disabled confirm opens no approval and cancels nothing', !(await approvalUp()) && (await expCount()) === 1, { up: await approvalUp(), n: await expCount() });
await why.fill('اتسجل بالغلط من الكاشير'); await sleep(300);
K(1, 'with a reason the confirm is enabled', !(await yes.isDisabled()));
await yes.click(); await sleep(1100);
K(1, 'the confirm asks an approval window (the approver name is recorded) before anything changes', (await approvalUp()) && (await expCount()) === 1, { up: await approvalUp() });
const apTxt = await txtOf('#novaSaleApproval');
K(1, 'the approval window names the amount and the reason', /20/.test(apTxt || '') && /اتسجل بالغلط/.test(apTxt || ''), apTxt);
await shot('1-approval');
await page.locator('#novaSaleApproval [data-sa-cancel]').click(); await sleep(900);
K(1, 'refusing the approval cancels nothing (expense and drawer line stay)', (await expCount()) === 1 && (await cashOuts()) === co0 && !((await lsj('nova-rx-expvoid-v1')) || {})[Object.keys((await lsj('nova-rx-expvoid-v1')) || {})[0]], { n: await expCount(), co: await cashOuts() });
await yes.click(); await sleep(1100); await approve('سلمى خالد', null); await sleep(1500);
const vmap = await lsj('nova-rx-expvoid-v1'), vk = vmap && Object.keys(vmap)[0];
K(1, 'after the approval the expense is cancelled, leaves the list and the 20 EGP is back in the drawer', (await expCount()) === 0 && (await cashOuts()) === co0 - 1, { n: await expCount(), co: await cashOuts(), co0 });
K(1, 'the approver (سلمى خالد) and the reason are recorded with the cancellation', vk && vmap[vk].by === 'سلمى خالد' && vmap[vk].why === 'اتسجل بالغلط من الكاشير', vmap);
const dex1 = await lsj('nova-rx-drawer-exp-v1');
K(1, 'the expense line on the shift report is marked cancelled with the approver and the reason', dex1 && dex1[0].voided && dex1[0].voided.by === 'سلمى خالد' && dex1[0].voided.why === 'اتسجل بالغلط من الكاشير', dex1 && dex1[0]);
const tt = await ev(`const c=document.getElementById('nxAccToast'); return c? c.innerText.replace(/\\s+/g,' ') : ''`);
K(1, 'the undo toast names the cancelled amount and the approver', /سلمى خالد/.test(tt) && /20/.test(tt), tt);
await shot('1-cancelled');
/* Ctrl+Z inside its time: the expense is back, and the undo is logged too */
if (PHONE) await page.locator('#nxAccToast [data-acc-undo]').click(); else { await ev(`document.activeElement && document.activeElement.blur && document.activeElement.blur(); return 1`); await page.keyboard.press('Control+z'); }
await sleep(1400);
K(1, 'undo (Ctrl+Z / the toast button) brings the expense and its drawer line back', (await expCount()) === 1 && (await cashOuts()) === co0 && !((await lsj('nova-rx-drawer-exp-v1'))?.[0]?.voided), { n: await expCount(), co: await cashOuts() });
/* cancel it again for good, so the log has both lines */
await ev(`document.querySelector('#novaExpensesSection [data-nsa-act="cancelexp"]').scrollIntoView({block:'center'}); return 1`); await sleep(300);
await page.locator('#novaExpensesSection [data-nsa-act="cancelexp"]').first().click(); await sleep(700); await page.locator('#nsaCxWhy').fill('تاني — مصروف مش مطلوب'); await sleep(200); await page.locator('[data-nsa-cancel-yes]').click(); await sleep(1000); await approve('سلمى خالد', null); await sleep(1400);
const lg = PHONE ? null : await logText(); /* the phone accounts layout keeps the activity log inside a «⋯» menu that this mouse script does not drive: NOT measured on the phone (desktop widths open the log) */
M('activity log', (lg || '').slice(0, 300));
if (PHONE) M('activity log on the phone', 'NOT opened — only 1366/1920 open it'); else K(1, 'the activity log has the cancellation with the approver and the reason', lg && /إلغاء مصروف/.test(lg) && /سلمى خالد/.test(lg) && /اتسجل بالغلط من الكاشير|تاني — مصروف مش مطلوب/.test(lg), (lg || '').slice(0, 700));
if (!PHONE) K(1, 'the activity log also has the logged undo of the cancellation', lg && /تراجع عن إلغاء مصروف/.test(lg), (lg || '').slice(0, 300));
await shot('1-log');

/* ================= item 3: Ctrl+Z belongs to its own screen ================= */
await tapNav('shift');
const exp1 = await ev(`return window.__novaRepData && window.__novaRepData.expected`);
await blindClose(exp1 != null ? exp1 : 100, '');
const closedNow = () => ev(`return document.querySelector('[data-page="shift"]') ? document.querySelector('[data-page="shift"]').dataset.shift : ''`);
K(0, 'shift 1 closed (blind)', (await closedNow()) !== 'open', await closedNow());
const sh3 = await ev(`const c=document.getElementById('nxShToasts'); return !!c && c.getClientRects().length>0`);
K(3, 'right after the closing the shift screen shows its undo toast', sh3);
await toReports();
const offScreen = await ev(`const c=document.getElementById('nxShToasts'); return !c || c.getClientRects().length===0 || getComputedStyle(c).display==='none'`);
K(3, 'on the accounts screen the shift toast (and its «تراجع») is not shown', offScreen);
if (!PHONE) {
  await ev(`document.activeElement && document.activeElement.blur && document.activeElement.blur(); return 1`);
  await page.keyboard.press('Control+z'); await sleep(1800);
  const wins = await ev(`return { ap: !!document.getElementById('novaSaleApproval'), dlg: !!document.querySelector('#nxShOpenDlg,#nxShConfirm,.nx-shdlg,dialog[open]:not(#nxShiftLock)'), reopen: !!document.querySelector('[id*=Reopen],[data-nx-reopen]'), page: document.body.dataset.activePage }`);
  K(3, 'Ctrl+Z on the accounts screen opens NO shift window (no approval, no reopen dialog) and stays on accounts', !wins.ap && !wins.dlg && !wins.reopen && wins.page === 'reports' && (await closedNow()) !== 'open', wins);
  await shot('3-accounts-ctrlz');
}
await tapNav('shift');
const back3 = await ev(`const c=document.getElementById('nxShToasts'); return !!c && c.getClientRects().length>0`);
M('shift toast back on the shift screen', back3);
if (!PHONE && back3) {
  await ev(`document.activeElement && document.activeElement.blur && document.activeElement.blur(); return 1`);
  await page.keyboard.press('Control+z'); await sleep(1500);
  K(3, 'Ctrl+Z on the shift screen still opens the reopen approval (approval + reason as before)', await approvalUp(), await approvalUp());
  if (await approvalUp()) { await page.locator('#novaSaleApproval [data-sa-cancel]').click(); await sleep(800); }
  K(3, 'refusing that approval leaves the shift closed', (await closedNow()) !== 'open');
}

/* ================= item 5: ONE «افتح وردية جديدة», the copies are OUT of the page ================= */
await sleep(700);
let o = await ev(OPENC);
K(5, `just closed: exactly 1 element in the page and 1 visible (dom ${o.dom} [${o.ids}], visible ${o.visible})`, o.dom === 1 && o.visible === 1, o);
for (let i = 0; i < 8; i++) await away();
o = await ev(OPENC); K(5, `after 8 round trips: dom ${o.dom}, visible ${o.visible}`, o.dom === 1 && o.visible === 1, o);
await sleep(8000); o = await ev(OPENC); K(5, `after 8 idle seconds: dom ${o.dom}, visible ${o.visible}`, o.dom === 1 && o.visible === 1, o);
await page.reload(); await sleep(3500); await tapNav('shift'); await sleep(2500);
o = await ev(OPENC); K(5, `after a reload: dom ${o.dom}, visible ${o.visible}`, o.dom === 1 && o.visible === 1, o);
for (let i = 0; i < 5; i++) await away();
await sleep(6000); o = await ev(OPENC); K(5, `after the reload + 5 round trips + 6 idle seconds: dom ${o.dom}, visible ${o.visible}`, o.dom === 1 && o.visible === 1, o);
await shot('5-card');
const inCard = await ev(`const b=document.getElementById('nxShOpenNewS'); return !!b && !!document.getElementById('novaShiftSummary') && document.getElementById('novaShiftSummary').contains(b)`);
K(5, 'the one button lives inside the closed-shift card', inCard);

/* ================= item 4: Orders while the shift is closed — «الوردية مقفولة» FIRST, no approval ever asked ================= */
const timeline = async (pg, ms) => { const seen = { ap: false, lock: false, frame: false, body: '' }; for (let i = 0; i < ms / 300; i++) { await pg.waitForTimeout(300); const r = await pg.evaluate(() => ({ ap: !!document.querySelector('#novaSaleApproval') && getComputedStyle(document.querySelector('#novaSaleApproval')).display !== 'none', lock: !!document.querySelector('dialog#nxShiftLock[open]'), frame: document.documentElement.classList.contains('nova-pur-open'), body: document.body.innerText.replace(/\s+/g, ' ').slice(0, 4000) })).catch(() => null); if (!r) continue; seen.ap = seen.ap || r.ap; seen.lock = seen.lock || r.lock; seen.frame = seen.frame || r.frame; seen.body = r.body; } return seen; };
const sa = await ctx.newPage(); await sa.addInitScript(() => { try { localStorage.setItem('nova-rx-language', 'ar'); localStorage.setItem('nova-fullscreen', 'off'); } catch (e) {} });
await sa.goto(BASE + 'purchases.html?lock=1'); await sa.waitForTimeout(2500);
const card = await sa.evaluate(() => { const vis = (e) => !!e && e.getClientRects().length > 0 && getComputedStyle(e).display !== 'none'; const s = document.getElementById('purLockShift'), g = document.getElementById('purLockGo'); const r = s && s.getBoundingClientRect(); return { shut: vis(document.querySelector('.pl-shut-box')), open: vis(document.querySelector('.pl-open-box')), shiftBtn: vis(s), goBtn: vis(g), h: r && Math.round(r.height), txt: document.getElementById('purLock').innerText.replace(/\s+/g, ' '), others: [...document.body.children].filter(e => e.id !== 'purLock' && e.tagName !== 'SCRIPT' && vis(e)).length }; });
K(4, `${W}px: /purchases with a closed shift says «الوردية مقفولة» first (no approval button), nothing else`, card.shut && !card.open && card.shiftBtn && !card.goBtn && /الوردية مقفولة/.test(card.txt) && /الطلبات والاستلام مقفولين لحد ما تفتح وردية/.test(card.txt) && card.others === 0 && card.h >= 44, card);
if (SHOTS) await sa.screenshot({ path: `${SHOTS}/r217-4-shut-${W}.png` }).catch(() => {});
await sa.close();
/* arriving in the app by the link / redirect: the shift message comes alone — no approval window at any moment */
const sb = await ctx.newPage(); await sb.addInitScript(() => { try { localStorage.setItem('nova-rx-language', 'ar'); localStorage.setItem('nova-fullscreen', 'off'); Object.defineProperty(navigator, 'webdriver', { get: () => false }); } catch (e) {} });
await sb.goto(BASE + 'purchases.html'); const tl = await timeline(sb, 9000);
K(4, `${W}px: a normal browser opening /purchases lands in the app: «الوردية مقفولة» appears and an approval window NEVER does`, tl.lock && !tl.ap && !tl.frame && !/النواقص|أرخص مورد|جهّز طلبية/.test((await sb.evaluate(() => { const f = document.getElementById('novaPurFrame'); try { return f && f.contentDocument ? f.contentDocument.body.innerText : ''; } catch (e) { return ''; } }))), { lock: tl.lock, ap: tl.ap, frame: tl.frame, url: sb.url() });
const lockTxt = await sb.evaluate(() => { const d = document.getElementById('nxShiftLock'); return d ? d.innerText.replace(/\s+/g, ' ') : ''; });
K(4, 'the closed-shift message says orders and receiving are closed until a shift is opened', /الوردية مقفولة/.test(lockTxt) && /الطلبات والاستلام مقفولين/.test(lockTxt), lockTxt);
if (SHOTS) await sb.screenshot({ path: `${SHOTS}/r217-4-appshut-${W}.png` }).catch(() => {});
await sb.close();
const sc = await ctx.newPage(); await sc.addInitScript(() => { try { localStorage.setItem('nova-rx-language', 'ar'); localStorage.setItem('nova-fullscreen', 'off'); } catch (e) {} });
await sc.goto(BASE + 'index.html?pur=needs'); const tl2 = await timeline(sc, 9000);
K(4, `${W}px: the deep link /?pur=needs with a closed shift shows the same message, no approval, no Orders content`, tl2.lock && !tl2.ap && !tl2.frame && !/أرخص مورد|جهّز طلبية/.test(tl2.body), { lock: tl2.lock, ap: tl2.ap, frame: tl2.frame });
await sc.close();

/* ================= item 2: the accounts summary lists EVERY closing of today (name, time, difference) ================= */
await tapNav('shift'); await sleep(800);
await page.locator('#nxShOpenNewS').click(); await sleep(800);
await page.locator('#nsoWho').fill('سلمى خالد'); await page.locator('#nxShdAmt').fill('100'); await page.locator('#nxShOpenDlg .go').click(); await sleep(1800);
if (await approvalUp()) { await approve('هاني فتحي', 'تسليم الدرج'); await sleep(1500); }
K(0, 'shift 2 opened', (await lsj('nova-rx-shift-v1'))?.cashier === 'سلمى خالد', await lsj('nova-rx-shift-v1'));
await tapNav('shift'); await blindClose(95, '');
if (await page.locator('#nxShConfirm').count() || (await approvalUp())) { /* a reason window for the difference */ }
const reasonBox = page.locator('#novaShiftNote'); 
let cl = await lsj('nova-rx-shift-closings-v1'); M('real closings so far', cl ? cl.length : 0);
/* volume: 5 more closings of today, cloned from the real ones with their own names / times / differences (seeded saved state) */
const seeded = await ev(`const L = JSON.parse(localStorage.getItem('nova-rx-shift-closings-v1') || '[]'); const base = L[L.length - 1]; const names = ['رنا حسن','ياسر عبد الله','دينا فؤاد','مروان سعيد','هبة نادر'], diffs = [12.5, -7.25, 0, -30, 4.75]; const now = Date.now(); names.forEach((n, i) => { const at = now - (i + 1) * 7 * 60000; const exp = 200 + i; L.push(Object.assign({}, base, { id: 'seed' + i, at: at, cashier: n, expected: exp, counted: exp + diffs[i], diff: diffs[i], note: '', reason: '', closeAp: '' })); }); L.sort((a, b) => a.at - b.at); localStorage.setItem('nova-rx-shift-closings-v1', JSON.stringify(L)); return L.length;`);
M('closings in saved state', seeded);
await page.reload(); await sleep(3500);
await toReports(); await sleep(1500);
const sumTxt = await ev(`const r=[...document.querySelectorAll('#novaRepActs .rep-act-t')].find(x=>/فرق تقفيل الوردية/.test(x.textContent)); if(!r) return null; r.scrollIntoView({block:'center',behavior:'instant'}); return { head: r.firstChild ? r.firstChild.textContent : '', n: r.querySelectorAll('li[data-sdi]').length, lines: [...r.querySelectorAll('li[data-sdi]')].map(li=>li.innerText.replace(/\\s+/g,' ').trim()), more: /كمان/.test(r.textContent) }`);
M('summary row', sumTxt);
const head = sumTxt && sumTxt.head, nHead = head && (/من (\d+)/.exec(head) || [])[1];
K(2, 'the row «فرق تقفيل الوردية» is on the accounts summary', !!sumTxt);
K(2, `every closing of today is a visible line: lines ${sumTxt && sumTxt.n}, title says ${nHead}, no «+N كمان» folding`, sumTxt && sumTxt.n === Number(nHead) && sumTxt.n >= 7 && !sumTxt.more, sumTxt);
const vis2 = await ev(`const r=[...document.querySelectorAll('#novaRepActs .rep-act-t')].find(x=>/فرق تقفيل الوردية/.test(x.textContent)); return [...r.querySelectorAll('li[data-sdi]')].map(li=>{ const q=li.getBoundingClientRect(), mx=q.left+q.width/2, my=q.top+q.height/2; const top=document.elementFromPoint(mx,my); return { ok: q.width>0&&q.height>0&&q.top>=0&&q.bottom<=innerHeight&&(li===top||li.contains(top)), t: li.innerText.replace(/\\s+/g,' ').trim() } })`);
K(2, 'each line is really on screen (not clipped, not covered)', vis2.length >= 7 && vis2.every(x => x.ok), vis2);
const parsed = (sumTxt ? sumTxt.lines : []).map(t => { const m = /([+−])\s*([\d.,]+)\s*ج\.م/.exec(t); return m ? (m[1] === '−' ? -1 : 1) * Number(m[2].replace(/,/g, '')) : (/(^|\s)0(\.0+)?\s*ج\.م/.test(t) ? 0 : NaN); });
const netShown = (() => { const m = /صافي\s*([+−]?)\s*([\d.,]+)/.exec(head || ''); return m ? (m[1] === '−' ? -1 : 1) * Number(m[2].replace(/,/g, '')) : NaN; })();
const sum = Math.round(parsed.reduce((a, b) => a + b, 0) * 100) / 100;
K(2, `the net in the title (${netShown}) is exactly the sum of the lines (${sum})`, isFinite(sum) && Math.abs(sum - netShown) < 0.006, { parsed, netShown });
K(2, 'each line carries a name, a time and a signed difference', (sumTxt ? sumTxt.lines : []).every(t => /\d{2}:\d{2}/.test(t) && /ج\.م/.test(t) && /[ء-ي]{2,}/.test(t)), sumTxt && sumTxt.lines);
await shot('2-summary');

/* ================= item 6: the phone «رجوع للبيع» button (open shift + the Orders approval) ================= */
if (PHONE) {
  await tapNav('shift'); await sleep(800);
  for (let i = 0; i < 4 && await page.locator('#nxShFin').count(); i++) { await page.locator('#nxShFinWhy').fill('غلطة عدّ — راجعنا الدرج'); await page.locator('#nxShFin [data-ok]').click(); await sleep(1200); if (await approvalUp()) await approve('هاني فتحي', null); await sleep(600); }
  for (let i = 0; i < 4 && await page.locator('#nxShFin').count(); i++) { await page.locator('#nxShFinWhy').fill('غلطة عدّ — راجعنا الدرج'); await page.locator('#nxShFin [data-ok]').click(); await sleep(1200); if (await approvalUp()) await approve('هاني فتحي', null); await sleep(600); }
  await page.locator('#nxShOpenNewS').click(); await sleep(800);
  await page.locator('#nsoWho').fill('منى علي'); await page.locator('#nxShdAmt').fill('100'); await page.locator('#nxShOpenDlg .go').click(); await sleep(1800);
  if (await approvalUp()) { await approve('هاني فتحي', 'تسليم الدرج'); await sleep(1500); }
  await tapNav('sale'); await sleep(800);
  await page.locator('[data-bnav="purchases"]').first().click(); await sleep(1800); if (await approvalUp()) await approve('هاني فتحي', null); await sleep(3500);
  const fr = page.frameLocator('#novaPurFrame'), lb = fr.locator('[data-shell-leave]');
  K(6, 'the frame is open and has ONE «رجوع للبيع» button', (await lb.count()) === 1);
  const bx = await lb.boundingBox().catch(() => null), nm = await lb.getAttribute('aria-label').catch(() => ''), tx = await lb.innerText().catch(() => '');
  const fb = await frameInfo();
  K(6, `its tap target is at least 44px high and wide (${bx && Math.round(bx.width)}x${bx && Math.round(bx.height)}) and fully inside the screen`, bx && bx.height >= 43.5 && bx.width >= 43.5 && bx.x >= 0 && bx.y >= 0 && bx.x + bx.width <= W && bx.y + bx.height <= H, bx);
  K(6, 'its name is clear (visible text «رجوع للبيع», accessible name «رجوع لشاشة البيع»)', /رجوع للبيع/.test(tx) && /رجوع لشاشة البيع/.test(nm), { tx, nm });
  await shot('6-leave');
  await lb.click(); await sleep(1800);
  const ap = await ev(`return document.body.dataset.activePage`), fo = await frameInfo();
  K(6, 'pressing it returns to the sale screen and Orders closes', ap === 'sale' && !fo.open, { ap, fo });
}
console.log(errors.length ? 'console/page errors: ' + JSON.stringify(errors) : 'console/page errors: []');
console.log(fails ? `FAILS ${fails} (passes ${passes})` : `ALL PASS ${passes}`);
await browser.close(); process.exit(fails ? 1 : 0);
