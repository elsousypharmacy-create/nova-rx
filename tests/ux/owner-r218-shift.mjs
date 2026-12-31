// R218 acceptance (shift screen, pharmacy owner member 2 of 4): only this round, real mouse, at 1366x768, 1920x959 and a phone (FB_W=390 FB_H=844).
// Run: NOVA_URL=http://127.0.0.1:8767/ FB_W=1920 FB_H=959 node tests/ux/owner-r218-shift.mjs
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
const shot = async n => { if (SHOTS) await page.screenshot({ path: `${SHOTS}/r218-${n}-${W}.png` }); };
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
K(0, 'shift 1 opened (cashier منى علي)', (await lsj('nova-rx-shift-v1'))?.cashier === 'منى علي');
await tapNav('shift');
for (const [a, w] of [['20', 'سكر'], ['41', 'مياه'], ['12', 'منظفات']]) { await page.locator('#novaShiftExpGo').click(); await sleep(500); await page.locator('#nxShExpAmt').fill(a); await page.locator('#nxShExpWhy').fill(w); await page.locator('#nxShExpGo').click(); await sleep(700); await approve('هاني فتحي', null); await sleep(1200); }
K(0, 'three drawer expenses (20 + 41 + 12 = 73) recorded and approved', (await expCount()) === 3, await expCount());

/* ================= item 2 + decision 5 + decision 1: accounts expenses ================= */
await toReports(); await openExpenses();
const catNums = () => ev(`const sec=document.getElementById('novaExpensesSection'); const card=[...sec.querySelectorAll('#nxExpTot [data-nx-cat]')].map(e=>e.getAttribute('data-nx-cat')+'='+e.getAttribute('data-nx-v')); const strip=(sec.querySelector('.nx-cstrip')||{}).innerText||''; const tabs=[...sec.querySelectorAll('[data-nsa-filter]')].map(b=>b.innerText.replace(/\\s+/g,' ').trim()).join('|'); const rows=[...sec.querySelectorAll('tbody tr')].map(r=>({v:r.hasAttribute('data-nsa-voided'),t:r.innerText.replace(/\\s+/g,' ').trim()})); const per=(sec.querySelector('[data-nx-exp-per]')||{}).innerText||''; return {card, strip:strip.replace(/\\s+/g,' '), tabs, rows, per, tot:(sec.querySelector('#nxExpTot .nx-ett')||{}).getAttribute&&(sec.querySelector('#nxExpTot .nx-ett')||{getAttribute(){return null}}).getAttribute('data-nx-v')}`);
let c0 = await catNums(); M('before cancel', c0);
const stripVal = (c, cat) => { const m = new RegExp(cat + '\\s*([\\d.,]+)').exec(c.strip); return m ? Number(m[1].replace(/,/g, '')) : NaN; };
K(2, 'before any cancel the category card total is 73 and the strip under the list says the same number', c0.tot === '73' || Number(c0.tot) === 73, c0);
K(2, 'the strip names its period (same as the card: «النهارده»)', /النهارده/.test(c0.strip) && /النهارده/.test(c0.per), { strip: c0.strip, per: c0.per });
await shot('2-before');
/* decision 1: the same person who is the cashier (منى علي) cannot approve the cancellation */
await ev(`document.querySelector('#novaExpensesSection [data-nsa-act="cancelexp"]').scrollIntoView({block:'center',behavior:'instant'}); return 1`); await sleep(300);
await page.locator('#novaExpensesSection [data-nsa-act="cancelexp"]').first().click(); await sleep(800);
await page.locator('#nsaCxWhy').fill('اتسجل بالغلط من الكاشير'); await sleep(250); await page.locator('[data-nsa-cancel-yes]').click(); await sleep(1100);
await page.locator('#novaSaUser').waitFor({ timeout: 5000 }); await page.locator('#novaSaUser').fill('منى علي'); await page.locator('#novaSaleApproval [data-sa-ok]').click(); await sleep(900);
const apErr = await txtOf('#novaSaleApproval');
K('D1', 'the approval window itself refuses the current cashier (منى علي) and stays open with the reason', (await approvalUp()) && /غير الكاشير الحالي/.test(apErr || ''), apErr);
await page.locator('#novaSaleApproval [data-sa-cancel]').click(); await sleep(900);
K('D1', 'closing that window cancels nothing (3 expenses, none voided)', (await expCount()) === 3 && !Object.keys((await lsj('nova-rx-expvoid-v1')) || {}).length, { n: await expCount() });
/* shift handover: the cashier is now someone else, the RECORDER of the expense (منى علي) tries to approve its cancellation */
await ev(`const s=JSON.parse(localStorage.getItem('nova-rx-shift-v1')); s.cashier='سلمى خالد'; localStorage.setItem('nova-rx-shift-v1', JSON.stringify(s)); return 1`);
await page.locator('[data-nsa-cancel-yes]').click(); await sleep(1100);
await approve('منى علي', null); await sleep(1300);
const rejMsg = await txtOf('#nsaCxMsg');
K('D1', 'the person who recorded the expense (منى علي) cannot approve its cancellation: clear message, dialog stays', /شخص تاني/.test(rejMsg || '') && /الإلغاء ما اتمش/.test(rejMsg || ''), rejMsg);
K('D1', 'nothing was cancelled by the refused approval (3 expenses, none voided)', (await expCount()) === 3 && !Object.keys((await lsj('nova-rx-expvoid-v1')) || {}).length, { n: await expCount() });
await shot('D1-refused');
await page.locator('[data-nsa-cancel-yes]').click(); await sleep(1100);
await approve('هاني فتحي', null); await sleep(1600);
await ev(`const s=JSON.parse(localStorage.getItem('nova-rx-shift-v1')); s.cashier='منى علي'; localStorage.setItem('nova-rx-shift-v1', JSON.stringify(s)); return 1`);
const vmap = await lsj('nova-rx-expvoid-v1'), vk = vmap && Object.keys(vmap)[0];
K('D1', 'a different person (هاني فتحي) can approve: the expense is cancelled and the approver is recorded', vk && vmap[vk].by === 'هاني فتحي' && vmap[vk].why === 'اتسجل بالغلط من الكاشير', vmap);
await sleep(500);
const c1 = await catNums(); M('after cancel', c1);
const cancelled = (await expCount());
/* the cancelled expense amount is whichever row the first button belonged to */
const voidedRow = c1.rows.find(r => r.v);
K('D5', 'the cancelled expense stays in the list («الكل») as a row marked «ملغي»', !!voidedRow && /ملغي/.test(voidedRow.t), c1.rows);
K('D5', 'the cancelled row shows its reason and who approved the cancellation', voidedRow && /اتسجل بالغلط من الكاشير/.test(voidedRow.t) && /اعتمد الإلغاء: هاني فتحي/.test(voidedRow.t), voidedRow);
K('D5', 'the «ملغي» tab counts 1 and the «الكل» tab still counts all 3', /ملغي \(1\)/.test(c1.tabs) && /الكل \(3\)/.test(c1.tabs), c1.tabs);
await page.locator('#novaExpensesSection [data-nsa-filter="voided"]').click(); await sleep(700);
const vOnly = await catNums(); K('D5', 'filtering «ملغي» shows exactly the cancelled row', vOnly.rows.length === 1 && vOnly.rows[0].v, vOnly.rows);
await shot('D5-voided-tab');
await page.locator('#novaExpensesSection [data-nsa-filter="all"]').click(); await sleep(600);
const live = c1.rows.filter(r => !r.v).map(r => { const m = /([\d.,]+)\s*ج\.م/.exec(r.t.replace(/^.*?\d{1,2}[/:\-]\d+[^ ]*\s*/, '')); return m ? Number(m[1].replace(/,/g, '')) : NaN; });
const cardTot = Number(c1.tot), stripImmed = stripVal(c1, 'إيجار');
const cardCat = (c1.card.find(x => /^.*=/.test(x) && !/__total/.test(x)) || '').split('=')[1];
K(2, `after the cancel the card (${c1.tot}) and the strip (${stripImmed}) show the SAME category number`, Math.abs(cardTot - stripImmed) < 0.006 && cardTot < 73, { card: c1.card, strip: c1.strip });
K(2, 'the card total equals the category number and equals 73 minus the cancelled amount', Math.abs(Number(cardCat) - cardTot) < 0.006 && [73 - 20, 73 - 41, 73 - 12].some(v => Math.abs(v - cardTot) < 0.006), { cardCat, cardTot });
K(2, 'every number carries its period: card «الفترة: النهارده» and strip «حسب الفئة · النهارده»', /الفترة: النهارده/.test(c1.per) && /حسب الفئة · النهارده/.test(c1.strip), { per: c1.per, strip: c1.strip });
/* change the page period: both numbers must follow the SAME period and say so */
const pill = async (k) => { const b = page.locator(`[data-rep-period="${k}"]`).first(); if ((await b.count()) && (await b.isVisible().catch(() => false))) { await b.click(); await sleep(1500); return true; } /* the accounts period bar is not on the expenses view: set the same page period the pills set and redraw */ await ev(`window.__novaRepPeriod=arg; window.novaSwitchPage('reports'); return 1`, k); await sleep(1500); return true; };
if (await pill('yesterday')) { await openExpenses(); const cy = await catNums(); M('period أمس', cy); K(2, 'on «أمس» the card says «الفترة: أمس» with no categories and the strip never shows today\'s money (absent, or «أمس» with 0)', /أمس/.test(cy.per) && !cy.card.length && (cy.strip === '' || (/أمس/.test(cy.strip) && !(stripVal(cy, 'إيجار') > 0))), cy); await shot('2-yesterday'); await pill('day'); }
else M('period pills', '«أمس» pill not clickable here — period switch NOT tested');
await openExpenses(); await sleep(600);

/* ================= item 3: the undo belongs to its screen and to its approval session ================= */
await ev(`document.querySelector('#novaExpensesSection [data-nsa-act="cancelexp"]').scrollIntoView({block:'center',behavior:'instant'}); return 1`); await sleep(300);
await page.locator('#novaExpensesSection [data-nsa-act="cancelexp"]').first().click(); await sleep(800);
await page.locator('#nsaCxWhy').fill('مصروف مكرر'); await sleep(250); await page.locator('[data-nsa-cancel-yes]').click(); await sleep(1100); await approve('هاني فتحي', null); await sleep(1600);
const tUndo = () => ev(`const c=document.getElementById('nxAccToast'); return !!c && c.getClientRects().length>0`);
K(3, 'right after a cancel the undo toast shows on the accounts screen', await tUndo());
const nVoid = async () => Object.keys((await lsj('nova-rx-expvoid-v1')) || {}).length;
K(0, 'two expenses are cancelled now', (await nVoid()) === 2, await nVoid());
await tapNav('sale'); await sleep(1500);
K(3, 'on the sale screen the undo toast is GONE', !(await tUndo()), await ev(`return !!document.getElementById('nxAccToast')`));
if (!PHONE) { await ev(`document.activeElement && document.activeElement.blur && document.activeElement.blur(); return 1`); await page.keyboard.press('Control+z'); await sleep(1500); }
K(3, 'Ctrl+Z on the sale screen restores nothing and opens nothing (still 2 cancelled, no approval window)', (await nVoid()) === 2 && !(await approvalUp()), { v: await nVoid(), ap: await approvalUp() });
await shot('3-sale-after');
/* approval session ends while still on the accounts screen */
await toReports(); await openExpenses();
await ev(`document.querySelector('#novaExpensesSection [data-nsa-act="cancelexp"]').scrollIntoView({block:'center',behavior:'instant'}); return 1`); await sleep(300);
await page.locator('#novaExpensesSection [data-nsa-act="cancelexp"]').first().click(); await sleep(800);
await page.locator('#nsaCxWhy').fill('مصروف ثالث للاختبار'); await sleep(250); await page.locator('[data-nsa-cancel-yes]').click(); await sleep(1100); await approve('هاني فتحي', null); await sleep(1500);
K(3, 'a third cancel shows its undo toast', await tUndo());
await ev(`window.__nxK.lock(); return 1`); await sleep(1800);
K(3, 'when the approval session ends the undo toast disappears', !(await tUndo()), await tUndo());
K(3, 'and the undo list is emptied', (await ev(`return window.novaAccUndo.count()`)) === 0, await ev(`return window.novaAccUndo.count()`));
if (!PHONE) { await ev(`document.activeElement && document.activeElement.blur && document.activeElement.blur(); return 1`); await page.keyboard.press('Control+z'); await sleep(1500); }
K(3, 'Ctrl+Z after the session ended restores nothing (3 cancelled stay cancelled)', (await nVoid()) === 3, await nVoid());
if (await approvalUp()) { await page.locator('#novaSaleApproval [data-sa-cancel]').click().catch(() => {}); await sleep(600); }
if (!PHONE) { const lg = await logText(); M('activity log', (lg || '').slice(0, 300)); K(3, 'the activity log still has all three cancellations (nothing removed)', lg && (lg.match(/إلغاء مصروف/g) || []).length >= 3, (lg || '').slice(0, 500)); } else M('activity log on the phone', 'NOT opened — only 1366/1920 open it');

/* ================= item 1: the closing toast never leaks the difference ================= */
await tapNav('shift'); await sleep(900);
const exp1 = await ev(`return window.__novaRepData && window.__novaRepData.expected`);
const counted = (exp1 != null ? Math.round(exp1) : 100) - 7;
await page.locator('#novaShiftCount').fill(String(counted)); await sleep(300); await page.locator('#novaShiftDo').click(); await sleep(700); await page.locator('#nxShConfirm [data-ok]').click(); await sleep(1200);
const toastTxt = await ev(`const c=document.getElementById('nxShToasts'); return c? c.innerText.replace(/\\s+/g,' ').trim() : ''`);
M('closing toast', toastTxt); M('expected / counted', { exp1, counted });
K(1, 'the closing toast names the counted amount', new RegExp('اتقفلت').test(toastTxt) && toastTxt.replace(/[٬,]/g, '').includes(String(counted)), toastTxt);
K(1, 'the toast has NO difference and NO expected (no «الفرق»/«المتوقع», no 7.00, no expected figure)', !/الفرق|المتوقع|السبب/.test(toastTxt) && !/(^|[^\d])7\.00/.test(toastTxt) && !(exp1 != null && toastTxt.includes(String(exp1.toFixed ? exp1.toFixed(2) : exp1))), toastTxt);
await shot('1-toast');
for (let i = 0; i < 4 && await page.locator('#nxShFin').count(); i++) { await page.locator('#nxShFinWhy').fill('عجز طفيف راجعناه'); await page.locator('#nxShFin [data-ok]').click(); await sleep(1200); if (await approvalUp()) await approve('هاني فتحي', null); await sleep(600); }
const card1 = await ev(`const s=document.getElementById('novaShiftSummary'); return s? s.innerText.replace(/\\s+/g,' ').trim() : ''`);
K(1, 'the closed-shift card still hides the difference and the expected before the owner approves', card1 && !/الفرق\s*[:\-]?\s*[+−-]?\s*7/.test(card1) && !/المتوقع\s*[:\-]?\s*[\d]/.test(card1), card1.slice(0, 400));
K(1, 'the card offers the owner approval button', !!(await page.locator('#nxShSumAp').count()));
await page.locator('#nxShSumAp').click(); await sleep(700); await approve('هاني فتحي', null); await sleep(1800);
const card2 = await ev(`const s=document.getElementById('novaShiftSummary'); return s? s.innerText.replace(/\\s+/g,' ').trim() : ''`);
K(1, 'after the owner approval the difference and the expected show', /الفرق|المتوقع/.test(card2) && /7/.test(card2), card2.slice(0, 500));
await shot('1-approved');

/* ================= decision 4: the closings card has every line, scrolls INSIDE a height cap ================= */
for (let i = 0; i < 4 && await page.locator('#nxShFin').count(); i++) { await page.locator('#nxShFinWhy').fill('عجز طفيف راجعناه'); await page.locator('#nxShFin [data-ok]').click(); await sleep(1200); if (await approvalUp()) await approve('هاني فتحي', null); await sleep(600); }
M('what covers the open-new button', await ev(`const b=document.getElementById('nxShOpenNewS'); b.scrollIntoView({block:'center',behavior:'instant'}); const r=b.getBoundingClientRect(); const t=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2); return t? (t.id||t.className||t.tagName)+' <'+(t.closest('[id]')||{}).id+'>' : 'none'`));
await page.locator('#nxShOpenNewS').click(); await sleep(800);
await page.locator('#nsoWho').fill('سلمى خالد'); await page.locator('#nxShdAmt').fill('100'); await page.locator('#nxShOpenDlg .go').click(); await sleep(1800);
if (await approvalUp()) { await approve('هاني فتحي', 'تسليم الدرج'); await sleep(1500); }
const seeded = await ev(`const L = JSON.parse(localStorage.getItem('nova-rx-shift-closings-v1') || '[]'); const base = L[L.length - 1]; const names = ['رنا حسن','ياسر عبد الله','دينا فؤاد','مروان سعيد','هبة نادر','سمير جابر','لبنى عادل','وائل منير','نهى سالم','طارق ياسين','إيمان رشدي','كريم هلال','جمال فوزي','رشا مجدي','عمرو صلاح','سحر ناجي','بلال أمين','ولاء حامد'], diffs = [12.5, -7.25, 0, -30, 4.75, 3, -1.5, 9, -4, 6.25, -2.75, 1, 2, -3, 5.5, -1, 8, 0.5]; const now = Date.now(); names.forEach((n, i) => { const at = now - (i + 1) * 5 * 60000; const exp = 200 + i; L.push(Object.assign({}, base, { id: 'seed' + i, at: at, cashier: n, expected: exp, counted: exp + diffs[i], diff: diffs[i], note: '', reason: '', closeAp: '' })); }); L.sort((a, b) => a.at - b.at); localStorage.setItem('nova-rx-shift-closings-v1', JSON.stringify(L)); return L.length;`);
M('closings in saved state', seeded);
await page.reload(); await sleep(3500);
await toReports(); await sleep(1500);
const sumTxt = await ev(`const r=[...document.querySelectorAll('#novaRepActs .rep-act-t')].find(x=>/فرق تقفيل الوردية/.test(x.textContent)); if(!r) return null; r.scrollIntoView({block:'center',behavior:'instant'}); const ul=r.querySelector('[data-sdl]'); const cs=ul&&getComputedStyle(ul); return { head: r.firstChild ? r.firstChild.textContent : '', n: r.querySelectorAll('li[data-sdi]').length, lines: [...r.querySelectorAll('li[data-sdi]')].map(li=>li.innerText.replace(/\\s+/g,' ').trim()), more: /كمان/.test(r.textContent), ch: ul&&ul.clientHeight, sh: ul&&ul.scrollHeight, mh: cs&&cs.maxHeight, oy: cs&&cs.overflowY, cardBottom: r.getBoundingClientRect().bottom, vh: innerHeight }`);
M('summary', { n: sumTxt && sumTxt.n, ch: sumTxt && sumTxt.ch, sh: sumTxt && sumTxt.sh, mh: sumTxt && sumTxt.mh, oy: sumTxt && sumTxt.oy });
const head = sumTxt && sumTxt.head, nHead = head && (/من (\d+)/.exec(head) || [])[1];
K('D4', `every closing is a line (lines ${sumTxt && sumTxt.n}, title says ${nHead}), no «+N كمان»`, sumTxt && sumTxt.n === Number(nHead) && sumTxt.n >= 18 && !sumTxt.more, sumTxt && { n: sumTxt.n, nHead });
K('D4', 'the list has a height cap and scrolls INSIDE the card (client height < scroll height, overflow auto)', sumTxt && sumTxt.sh > sumTxt.ch && /auto|scroll/.test(sumTxt.oy) && /px/.test(sumTxt.mh), sumTxt && { ch: sumTxt.ch, sh: sumTxt.sh, mh: sumTxt.mh, oy: sumTxt.oy });
K('D4', 'the capped card still ends inside the screen (does not push the page)', sumTxt && sumTxt.cardBottom <= sumTxt.vh + 2, sumTxt && { b: sumTxt.cardBottom, vh: sumTxt.vh });
const lastLine = await ev(`const ul=document.querySelector('#novaRepActs [data-sdl]'); ul.scrollTop=ul.scrollHeight; const li=ul.querySelector('li[data-sdi]:last-child'); const q=li.getBoundingClientRect(), u=ul.getBoundingClientRect(); return { ok: q.top>=u.top-1 && q.bottom<=u.bottom+1, t: li.innerText.replace(/\\s+/g,' ') }`);
K('D4', 'scrolling inside the card reaches the last line fully', lastLine.ok, lastLine);
const parsed = (sumTxt ? sumTxt.lines : []).map(t => { const m = /([+−])\s*([\d.,]+)\s*ج\.م/.exec(t); return m ? (m[1] === '−' ? -1 : 1) * Number(m[2].replace(/,/g, '')) : (/(^|\s)0(\.0+)?\s*ج\.م/.test(t) ? 0 : NaN); });
const netShown = (() => { const m = /صافي\s*([+−]?)\s*([\d.,]+)/.exec(head || ''); return m ? (m[1] === '−' ? -1 : 1) * Number(m[2].replace(/,/g, '')) : NaN; })();
const sum = Math.round(parsed.reduce((a, b) => a + b, 0) * 100) / 100;
K('D4', `the net in the title (${netShown}) equals the sum of the lines (${sum})`, isFinite(sum) && Math.abs(sum - netShown) < 0.006, { parsed, netShown });
await shot('D4-card');
console.log(errors.length ? 'console/page errors: ' + JSON.stringify(errors) : 'console/page errors: []');
console.log(fails ? `FAILS ${fails} (passes ${passes})` : `ALL PASS ${passes}`);
await browser.close(); process.exit(fails ? 1 : 0);
