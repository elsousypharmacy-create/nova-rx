// R214 acceptance (shift screen, pharmacy owner member 2 of 4): only this round's six items, real mouse, at 1366x768 and 1920x959.
// Run: NOVA_URL=http://127.0.0.1:8766/ FB_W=1920 FB_H=959 node tests/ux/owner-r214-shift.mjs   (needs the repo served over http + Chromium)
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
const req = createRequire(import.meta.url); let pw; try { pw = req('@playwright/test'); } catch { pw = req('playwright'); }
const BASE = (process.env.NOVA_URL || 'http://127.0.0.1:8766/').replace(/\/?$/, '/');
const snap = JSON.parse(readFileSync(new URL('../../data/emergency-stock.json', import.meta.url), 'utf8'));
const W = +(process.env.FB_W || 1920), H = +(process.env.FB_H || 959), SHOTS = process.env.SHOTS || '';
const browser = await pw.chromium.launch({ executablePath: process.env.CHROME_PATH || undefined, args: ['--no-sandbox'] });
const ctx = await browser.newContext({ viewport: { width: W, height: H }, locale: 'ar-EG', serviceWorkers: 'block' });
await ctx.route('**/*', r => { const u = r.request().url(); return u.startsWith(BASE.slice(0, -1)) || u.startsWith('data:') || u.startsWith('blob:') ? r.continue() : r.abort(); });
const page = await ctx.newPage(); const errors = []; page.on('pageerror', e => errors.push(String(e.message || e)));
await page.route('**/emergency/stock.json', r => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(snap) }));
await page.addInitScript(() => { try { if (!sessionStorage.getItem('s')) { localStorage.clear(); sessionStorage.setItem('s', '1'); } localStorage.setItem('nova-rx-language', 'ar'); localStorage.setItem('nova-ux1212', 'on'); localStorage.setItem('nova-fullscreen', 'off'); } catch {} window.print = () => {}; window.NOVA_STOCK_PROBE = true; });
const sleep = ms => page.waitForTimeout(ms);
const ev = (body, arg) => page.evaluate(new Function('arg', body), arg);
let fails = 0, passes = 0;
const K = (item, name, ok, d = '') => { if (ok) passes++; else fails++; console.log((ok ? 'PASS ' : 'FAIL ') + `[item ${item}] ` + name + (ok || !d ? '' : '  ' + String(typeof d === 'string' ? d : JSON.stringify(d)).slice(0, 700))); };
const M = (k, v) => console.log('  MEASURED ' + k + ': ' + (typeof v === 'string' ? v : JSON.stringify(v)));
const shot = async n => { if (SHOTS) await page.screenshot({ path: `${SHOTS}/r214-${n}-${W}.png` }); };
const txtOf = sel => ev(`const e=document.querySelector(arg); return e? e.innerText.replace(/\\s+/g,' ').trim() : null;`, sel);
const rectOf = sel => ev(`const e=document.querySelector(arg); if(!e||!e.getClientRects().length) return null; const r=e.getBoundingClientRect(); return [Math.round(r.left),Math.round(r.top),Math.round(r.width),Math.round(r.height)];`, sel);
const toastText = () => ev(`const c=document.getElementById('nxShToasts'); return c? c.innerText.replace(/\\s+/g,' ').trim() : '';`);
const toastBtns = () => ev(`const c=document.getElementById('nxShToasts'); return c? [...c.querySelectorAll('button')].map(b=>b.textContent.trim()) : [];`);
const approvalUp = () => page.locator('#novaSaleApproval').isVisible().catch(() => false);
const approve = async (who, why) => { await page.locator('#novaSaUser').waitFor({ timeout: 4000 }); await page.locator('#novaSaUser').fill(who); if (why != null && await page.locator('#novaSaWhy').count()) await page.locator('#novaSaWhy').fill(why); await page.locator('#novaSaleApproval [data-sa-ok]').click(); await sleep(900); };
const lsj = k => ev(`try { return JSON.parse(localStorage.getItem(arg)); } catch (e) { return null; }`, k);

await page.goto(BASE + 'index.html#sale');
await page.waitForFunction(() => window.novaCatalog && window.novaCatalog.source === 'STOCK LIVE' && window.novaSales, null, { timeout: 30000 });
await sleep(1500);
const stamp = await ev(`return document.documentElement.getAttribute('data-nx-build')`);
console.log('STAMP', stamp);
await page.locator('[data-page="shift"]').first().click(); await sleep(1200);
await page.locator('#novaShiftOpenBtn').click(); await sleep(700);
await page.locator('#nsoWho').fill('منى علي'); await page.locator('#nxShdAmt').fill('100'); await page.locator('#nxShOpenDlg .go').click(); await sleep(1500);
K(0, 'first shift opened with no previous closing (no approval asked)', !(await approvalUp()) && (await lsj('nova-rx-shift-v1'))?.cashier === 'منى علي', await lsj('nova-rx-shift-v1'));

/* ---------- item 1: the toast of an approved drawer expense ---------- */
const addExp = async (amt, why) => { await page.locator('#novaShiftExpGo').click(); await sleep(500); await page.locator('#nxShExpAmt').fill(String(amt)); await page.locator('#nxShExpWhy').fill(why); await page.locator('#nxShExpGo').click(); await sleep(700); await approve('هاني فتحي', null); await sleep(900); };
const outs0 = await ev(`return (window.novaCashOut&&window.novaCashOut.list?window.novaCashOut.list():[]).length`);
await addExp(20, 'سكر وشاي للمحل');
const tb = await toastBtns(), tt = await toastText();
M('expense toast', tt + ' | buttons: ' + tb.join(' / '));
const undoVisible = await ev(`return [...document.querySelectorAll('button,[role=button],a')].filter(b=>b.offsetParent&&/تراجع|Undo/.test(b.textContent)&&!b.closest('#nxShToasts')).map(b=>b.textContent.trim())`);
K(1, 'the toast of an approved drawer expense offers ONLY «إلغاء المصروف» (no plain «تراجع»)', tb.length === 1 && /إلغاء المصروف/.test(tb[0]) && !tb.some(x => /^تراجع/.test(x)), tb);
K(1, 'no other «تراجع» button / undo toast of the accounts screen appears anywhere', undoVisible.length === 0, undoVisible);
await page.keyboard.press('Control+z'); await sleep(900);
const outs1 = await ev(`return (window.novaCashOut&&window.novaCashOut.list?window.novaCashOut.list():[]).length`);
const dx1 = await lsj('nova-rx-drawer-exp-v1');
K(1, 'Ctrl+Z does NOT take the approved expense back (drawer line kept, record not cancelled)', outs1 === outs0 + 1 && dx1 && dx1.length === 1 && !dx1[0].voided && !(await approvalUp()), { outs0, outs1, dx1 });
await shot('1-toast');
/* the one remaining way back = the toast button: a FRESH approval + a mandatory reason, by someone other than the cashier */
await page.locator('#nxShToasts button').first().click(); await sleep(800);
const apUp = await approvalUp(); const needWhy = await page.locator('#novaSaWhy').count();
K(1, 'cancelling opens the approval window with a reason box (fresh approval, reason required)', apUp && needWhy > 0, { apUp, needWhy });
await page.locator('#novaSaUser').fill('هاني فتحي'); await page.locator('#novaSaleApproval [data-sa-ok]').click(); await sleep(700);
const dx2 = await lsj('nova-rx-drawer-exp-v1');
K(1, 'cancelling with an empty reason is refused (nothing cancelled)', dx2 && !dx2[0].voided && await approvalUp(), { dx2 });
await page.locator('#novaSaUser').fill('منى علي'); await page.locator('#novaSaWhy').fill('غلطة'); await page.locator('#novaSaleApproval [data-sa-ok]').click(); await sleep(1000);
const dx3 = await lsj('nova-rx-drawer-exp-v1');
K(1, 'approver = the cashier is refused (nothing cancelled)', dx3 && !dx3[0].voided, { dx3 });
if (await approvalUp()) { await page.keyboard.press('Escape'); await sleep(400); }
if (!(dx3 && dx3[0].voided)) { await addExp(5, 'صرف تاني'); } /* a second expense to keep */
if (!(await lsj('nova-rx-drawer-exp-v1')).find(x => x.voided)) { await page.locator('#nxShToasts button').first().click(); await sleep(800); await approve('هاني فتحي', 'مصروف اتسجل بالغلط'); }
const dx4 = await lsj('nova-rx-drawer-exp-v1');
K(1, 'cancelling with another person + a reason works and is recorded', dx4 && dx4.some(x => x.voided && x.voided.why === 'مصروف اتسجل بالغلط' && x.voided.by === 'هاني فتحي'), dx4);

/* ---------- blind close with a difference ---------- */
await page.locator('#novaShiftNote').fill('ملاحظة سرية ٧٧'); await page.locator('#novaShiftCount').fill('130'); await sleep(300);
await page.locator('#novaShiftDo').click(); await sleep(700); await page.locator('#nxShConfirm [data-ok]').click(); await sleep(1500);
const sm = await txtOf('#novaShiftSummary');
M('blind summary', sm);
const pendRect = await rectOf('#nxShDone [data-pend]');
K(3, 'blind close with a difference: «التقفيل ناقص» is visible BEFORE the approval', !!pendRect && /التقفيل ناقص/.test(sm), { pendRect, sm });
K(3, '… and shows NO numbers of the difference (no expected / no ± amount / no عجز-زيادة)', !/المتوقع\s+\d|الفرق\s+[+−-]?\d|[+−]\s?\d+\.\d\d|عجز|زيادة/.test(sm.replace(/المتوقع والفرق مخفيين لحد الاعتماد/, '')) && /مخفيين لحد الاعتماد/.test(sm), sm);
const bodyTxt = await ev(`return document.body.innerText`);
K(5, 'the note of the closing is hidden from the shift screen until the approval', !/ملاحظة سرية/.test(bodyTxt), 'note leaked on the page');
K(5, 'the toast of the closing shows no note either', !/ملاحظة سرية/.test(await toastText()), await toastText());
const pr = await ev(`const b=document.getElementById('nxShPrintRep')||document.getElementById('novaShiftPrintAfter'); const w=document.getElementById('nxShPrW'); return {cls:b&&b.className, aria:b&&b.getAttribute('aria-disabled'), why:w&&w.textContent};`);
const brect = await rectOf('#novaShiftPrintAfter, #nxShPrintRep'), wrect = await rectOf('#nxShPrW');
M('print button + reason', { pr, brect, wrect });
const near = brect && wrect && Math.abs((wrect[1] + wrect[3] / 2) - (brect[1] + brect[3] / 2)) < Math.max(brect[3], wrect[3]) && (Math.abs(wrect[0] - (brect[0] + brect[2])) < 40 || Math.abs(brect[0] - (wrect[0] + wrect[2])) < 40);
const inView = r => r && r[0] >= 0 && r[1] >= 0 && r[0] + r[2] <= W && r[1] + r[3] <= H;
K(6, 'print button looks disabled (not-ready style + aria-disabled) while the closing is blind / incomplete', pr.aria === 'true' && /nx-notready/.test(pr.cls || ''), pr);
K(6, 'the reason is visible BESIDE the button (same row, touching, inside the window, no overlap)', !!pr.why && near && inView(brect) && inView(wrect) && !(wrect[0] < brect[0] + brect[2] && wrect[0] + wrect[2] > brect[0] && wrect[1] < brect[1] + brect[3] && wrect[1] + wrect[3] > brect[1]), { brect, wrect, why: pr.why });
await shot('2-blind-summary');
/* the note and the reason stay hidden even after pressing print while blind: it asks for the approval, it never opens a hidden window */

/* reveal (approval) → the reason window starts EMPTY */
await page.locator('#nxShSumAp').click(); await sleep(700); await approve('هاني فتحي', null); await sleep(1500);
const finUp = await page.locator('#nxShFin').isVisible().catch(() => false);
const finVal = finUp ? await ev(`return document.getElementById('nxShFinWhy').value`) : null;
K(3, 'after the approval the reason window opens and its box starts EMPTY (not filled with the closing note)', finUp && finVal === '', { finUp, finVal });
await shot('3-reason-window');
if (finUp) { await page.locator('#nxShFinWhy').fill('فكة ناقصة من الدرج'); await page.locator('#nxShFin [data-ok]').click(); await sleep(1500); }
const sm2 = await txtOf('#novaShiftSummary'), body2 = await ev(`return document.body.innerText`);
K(5, 'after the approval + reason the note and the reason are shown again', /ملاحظة سرية/.test(sm2) && /فكة ناقصة من الدرج/.test(sm2), sm2);
const pr2 = await ev(`const b=document.getElementById('nxShPrintRep')||document.getElementById('novaShiftPrintAfter'); return {cls:b&&b.className, aria:b&&b.getAttribute('aria-disabled'), why:!!document.getElementById('nxShPrW')};`);
K(6, 'once the closing is complete the print button is a normal button and the reason line is gone', pr2.aria == null && !/nx-notready/.test(pr2.cls || '') && !pr2.why, pr2);
await page.locator('#novaShiftPrintAfter, #nxShPrintRep').first().click(); await sleep(2200);
const rep = await txtOf('#novaDayReportModal'); M('report', (rep || '').slice(0, 1500));
K(4, 'the report body has its own line for the closing approver with the name', !!rep && /معتمد التقفيل\s*هاني فتحي/.test(rep), (rep || '').slice(0, 600));
const hasVoid = !!rep && /ملغي/.test(rep) && /مصروف من الدرج/.test(rep);
K(4, 'the cancelled drawer expense is clearly marked «ملغي» (one row, not two movements)', hasVoid && (rep.match(/مصروف من الدرج/g) || []).length === (await lsj('nova-rx-drawer-exp-v1')).length, (rep || '').slice(0, 900));
await ev(`const m=document.getElementById('novaDayReportModal'); const w=document.createTreeWalker(m,NodeFilter.SHOW_TEXT); let n; while((n=w.nextNode())){ if(/ملغي/.test(n.nodeValue)){ n.parentElement.scrollIntoView({block:'center'}); break; } } return 1;`); await sleep(500); await shot('4-report');
await page.keyboard.press('Escape'); await sleep(500);
if (await page.locator('#novaDayReportModal').isVisible().catch(() => false)) { const x = page.locator('#novaDayReportModal button').filter({ hasText: /إغلاق|✕|×/ }).first(); await x.click().catch(() => {}); await sleep(400); }

/* ---------- item 2: a start float different from the last closing ---------- */
const openNew = async (who, amt) => { await page.locator('#nxShOpenNewS:visible, #nxShBigOpen:visible, #novaShiftOpenNew:visible').first().click(); await sleep(700); await page.locator('#nsoWho').fill(who); await page.locator('#nxShdAmt').fill(String(amt)); await sleep(200); };
const last = (await lsj('nova-rx-shift-closings-v1')).slice(-1)[0]; M('last closing counted', last && last.counted);
await openNew('سلمى خالد', 90);
const carry = await txtOf('[data-carry]');
K(2, 'the opening window says an approval + reason are needed when the float differs', /اعتماد/.test(carry || '') && /سبب/.test(carry || ''), carry);
await page.locator('#nxShOpenDlg .go').click(); await sleep(900);
const a1 = await approvalUp(), a1why = await page.locator('#novaSaWhy').count();
K(2, 'pressing open does NOT open the shift: the approval window (with a mandatory reason box) comes first', a1 && a1why > 0 && (await lsj('nova-rx-shift-v1'))?.cashier !== 'سلمى خالد', { a1, a1why });
await shot('5-start-approval');
await page.locator('#novaSaUser').fill('هاني فتحي'); await page.locator('#novaSaleApproval [data-sa-ok]').click(); await sleep(800);
K(2, 'an empty reason is refused: the shift stays closed', await approvalUp() && (await lsj('nova-rx-shift-v1'))?.cashier !== 'سلمى خالد', '');
await page.locator('#novaSaUser').fill('سلمى خالد'); await page.locator('#novaSaWhy').fill('فلوس طلعت للبنك'); await page.locator('#novaSaleApproval [data-sa-ok]').click(); await sleep(900);
const stA = await lsj('nova-rx-shift-v1'), errA = await txtOf('#nxShOpenDlg [data-err]');
K(2, 'the new cashier cannot approve her own float: refused, shift still closed', stA?.cashier !== 'سلمى خالد' && !!errA, { stA: stA && stA.cashier, errA });
if (await approvalUp()) { await page.keyboard.press('Escape'); await sleep(400); }
await page.locator('#nxShOpenDlg .go').click(); await sleep(900); await page.locator('#novaSaUser').fill('هاني فتحي'); await page.locator('#novaSaWhy').fill('فلوس طلعت للبنك'); await page.locator('#novaSaleApproval [data-sa-ok]').click(); await sleep(1800);
const stB = await lsj('nova-rx-shift-v1'), sfk = await lsj('nova-rx-start-float-edits-v1');
K(2, 'with another person + a reason the shift opens with the written float, and the approver + reason are recorded', stB?.cashier === 'سلمى خالد' && Number(stB.float) === 90 && sfk && sfk.slice(-1)[0] && sfk.slice(-1)[0].by === 'هاني فتحي' && sfk.slice(-1)[0].why === 'فلوس طلعت للبنك', { stB, sfk });
const bodyNew = await ev(`return document.body.innerText`);
K(5, 'the NEW (blind) shift screen shows nothing of the previous closing\'s note and reason', !/ملاحظة سرية/.test(bodyNew) && !/فكة ناقصة من الدرج/.test(bodyNew), (bodyNew.match(/.{30}ملاحظة سرية.{10}/) || [''])[0]);
/* the matching float needs nothing: close this shift, open the next one with «نفس المعدود» */
await page.locator('#novaShiftCount').fill('95'); await sleep(200); await page.locator('#novaShiftDo').click(); await sleep(700); await page.locator('#nxShConfirm [data-ok]').click(); await sleep(1500);
const last2 = (await lsj('nova-rx-shift-closings-v1')).slice(-1)[0];
if (await page.locator('#nxShFin').isVisible().catch(() => false)) { await page.keyboard.press('Escape'); }
await openNew('سلمى خالد', last2 ? last2.counted : 95);
await page.locator('#nxShOpenDlg .go').click(); await sleep(1500);
K(2, 'a float equal to the last count opens at once, with no approval window', !(await approvalUp()) && (await lsj('nova-rx-shift-v1'))?.cashier === 'سلمى خالد' && !(await page.locator('#nxShOpenDlg').count()), '');

console.log(`console/page errors: ${JSON.stringify(errors)}`);
console.log(fails ? `FAIL ${fails} (pass ${passes})` : `ALL PASS ${passes}`);
await browser.close();
process.exit(fails ? 1 : 0);
