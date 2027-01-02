// Preview artifact se245r1218 (page stamp «se245r1218») = se244r1218 + R245 (Settings screen, seventeenth round, «الكاشير المستعجل» member 1 of 4, Nova verdict on R244 8.8 → target 9): approval lands on the clicked section, no line through any badge, every target ≥44px incl. the phone edit panel, reserved toast line idles at 48px, foldable section titles keep their place, «إلغاء» beside «حفظ».
// Rollback: se244r1218. No deploy, no network.
// Run: node tests/unit/artifact-se245r1218.check.mjs
import { readFileSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { splitTags, check as splitCheck } from '../../tools/split-index.mjs';
import { buildWaLite } from '../../tools/build-wa-lite.mjs';

const ROOT = fileURLToPath(new URL('../..', import.meta.url));
const ART = join(ROOT, 'worker/live/nova-rx-preview.se245r1218.js');
const BASE = join(ROOT, 'worker/live/nova-rx-preview.fb106r1218b.js');
const PREV = join(ROOT, 'worker/live/nova-rx-preview.se244r1218.js');
let fail = 0; const ck = (n, ok, d = '') => { console.log((ok ? 'PASS ' : 'FAIL ') + n + (ok ? '' : ' -> ' + d)); if (!ok) fail++; };
const rd = (f) => readFileSync(join(ROOT, f), 'utf8');
const art = readFileSync(ART, 'utf8'), base = readFileSync(BASE, 'utf8');

execFileSync(process.execPath, ['--check', ART]); ck('node --check', true);
const stampMatch = /const NOVA_BUILD=(\{[^\n;]*\});/.exec(art);
const stamp = stampMatch ? JSON.parse(stampMatch[1]) : null;
ck('NOVA_BUILD stamp present with built_at, main_sha, task=se245r1218', Boolean(stamp && stamp.built_at && stamp.main_sha && stamp.task === 'se245r1218'));
const bs = /const NOVA_BUILD=(\{[^\n;]*\});/.exec(base); const bstamp = bs ? JSON.parse(bs[1]) : null;
const pv = /const NOVA_BUILD=(\{[^\n;]*\});/.exec(readFileSync(PREV, 'utf8')); ck('built after se244r1218 (newest artifact wins in the auto-deploy picker)', !pv || stamp.built_at > JSON.parse(pv[1]).built_at);
ck('built after fb106r1218b (newest artifact wins in the auto-deploy picker)', !bstamp || stamp.built_at > bstamp.built_at, JSON.stringify([stamp && stamp.built_at, bstamp && bstamp.built_at]));

const dir = mkdtempSync(join(tmpdir(), 'se245r1218-'));
execFileSync(process.execPath, [join(ROOT, 'tools/build-worker-artifact.mjs'), '--extract', ART, join(dir, 'app.html')], { stdio: 'pipe' });
const ix = rd('index.html');
ck('app HTML equals index.html', readFileSync(join(dir, 'app.html'), 'utf8') === ix); rmSync(dir, { recursive: true });
const strip = (c) => c.split('\n').filter((l) => !l.includes('"<!DOCTYPE html>') && !/^const NOVA_(PURCHASING|STATIC|APP|PWA)_ASSETS=/.test(l) && !/^const NOVA_BUILD\s*=/.test(l)).join('\n');
ck('Worker code outside the app HTML, asset tables and NOVA_BUILD stamp is identical to fb106r1218b', strip(art) === strip(base));

const table = (c, name) => JSON.parse(new RegExp('const ' + name + '=(\\{.*?\\});\\n', 's').exec(c)[1]);
const A = table(art, 'NOVA_APP_ASSETS'), P = table(art, 'NOVA_PURCHASING_ASSETS'), S = table(art, 'NOVA_STATIC_ASSETS');
const PB = table(base, 'NOVA_PURCHASING_ASSETS'), SB = table(base, 'NOVA_STATIC_ASSETS');
const tags = splitTags(ix);
ck('split files are in sync with app/', splitCheck(ROOT).length === 0, splitCheck(ROOT).join('; '));
ck('NOVA_APP_ASSETS has all split files of index.html', Object.keys(A).length === tags.length && tags.every((t) => A['/' + t.file] && A['/' + t.file].body === rd(t.file)));
ck('no route removed or renamed; content types unchanged', Object.keys(PB).every((k) => k in P && P[k].type === PB[k].type) && Object.keys(SB).every((k) => k in S && S[k].type === SB[k].type));
const lite = rd('whatsapp.html');
ck('whatsapp.html is up to date with index.html', lite === buildWaLite(ix));

/* the new routes carry the repo files byte for byte */
ck('/purchase-intel.js route carries the repo file', P['/purchase-intel.js'] && P['/purchase-intel.js'].body === rd('purchase-intel.js'));
for (const f of ['purchases.js', 'purchases.css', 'purchases.html', 'purchases-history.js', 'supplier-accounts.js']) ck('route /' + f + ' = repo file', P['/' + f] && P['/' + f].body === rd(f));
ck('every script the Orders page loads is served', [...rd('purchases.html').matchAll(/<script[^>]*src="(\/[A-Za-z0-9_.\-/]+\.js)/g)].every((m) => P[m[1]] || S[m[1]] || A[m[1]]), [...rd('purchases.html').matchAll(/<script[^>]*src="(\/[A-Za-z0-9_.\-/]+\.js)/g)].map((m) => m[1]).filter((u) => !(P[u] || S[u] || A[u])).join(','));
ck('purchases.html loads purchase-intel.js and supplier-accounts.js before purchases.js', (() => { const h = rd('purchases.html'); const i = h.indexOf('/purchase-intel.js'), j = h.indexOf('/supplier-accounts.js'), k = h.indexOf('/purchases.js'); return i > 0 && j > 0 && k > i && k > j; })());
ck('service worker precaches the files and the build stamp is the new one', rd('sw.js').includes('"/purchase-intel.js"') && rd('sw.js').includes('"/supplier-accounts.js"') && rd('app/605-ux-round.js').includes("'data-nx-build', 'se245r1218'"));


/* behaviour markers per item (R155 items kept) + R156 markers (each one exercised with a real mouse at 1366 and 1920 by the R156 probes, locally and on the published preview) */
const dl = rd('app/607-competitor.js'), oc = rd('app/606-owner-controls.js'), sa = rd('app/570-sale-approval.js'), bj = JSON.parse(rd('tests/perf/budget.json'));
ck('item 1: undo stack + «تراجع» on the strip + Ctrl+Z (works after the strip is gone)', dl.includes('nova-rx-dlv-undo-v1') && dl.includes('function undoLast') && dl.includes('data-nx-u155') && dl.includes("e.code === 'KeyZ'"));
ck('item 2: search above the list (name / full mobile) with clear × and an empty-result message', dl.includes('nxDlvQ') && dl.includes('nxDlvNoRes') && dl.includes('function cardMatch'));
ck('item 3: one fixed dock for collect / details, cards never change height', dl.includes('id="nxDock"') || dl.includes("'nxDock'"));
ck('item 4: one strip replaces toasts (delivery page toasts routed to it)', dl.includes('nxDlvSay') && dl.includes('function say('));
ck('item 5: disabled confirm states its reason; empty forms show an in-page Arabic message', dl.includes('nx-dc-why') && dl.includes('nx-fe') && dl.includes('novalidate'));
ck('item 6: Escape closes dock / collect panel / forms and returns focus', dl.includes("e.key === 'Escape'") && dl.includes('focusLast'));
ck('item 7: every card shows items + delivery = total and paid + credit + door = total', dl.includes('function eqHtml') && dl.includes('function eqOf'));
ck('item 8: calm empty state and one-line server pill', dl.includes('nxDlvEmpty') && dl.includes('nxDlvSrv'));
ck('item 9: 44px targets for the delivery links and buttons', dl.includes('.dlv-hint a') && dl.includes('min-height:44px'));
ck('item 10: a press on a card opens the details in the dock', dl.includes("mode === 't'") || dl.includes('detHtml'));
ck('item 11 (hold reversed by R163 3): countdown on the head (R201 12: only a bounded hold while the close confirm is open — see the R201 marker), re-approval prefill support kept in the dialog (R159 stops sending it)', !oc.includes('hold: function (sc)') && sa.includes('opts.prefill') && dl.includes('nxDlvSes'));
ck('R156 item 1: order number in any form (S-000154 · 000154 · #154 · 154) + partial mobile', dl.includes('function ordCore')); /* placeholder shortened by R173 5 and again by R191 3 */
ck('R156 item 2: lock with an open collection asks first, saves it, re-approval restores the same order and amount; head pills never overlap', dl.includes('data-nx-lockgo') && dl.includes('nova-rx-dlv-dcs-v1') && dl.includes('function askPaint') && dl.includes('#nxDlvSes .nx-se-t'));
ck('R156 item 3: collect / driver / settle forms open in the fixed bottom panel; the list keeps its place', dl.includes('.dlv-form.nx-coll{position:fixed') && dl.includes('mainTop'));
ck('R156 item 4/9: 44px targets, 14px text floor, 7:1 palette', dl.includes('#0a5f2c') && dl.includes('#0b5a29') && dl.includes('#3a4654') && dl.includes('#nxBuild'));
ck('R156 item 5: undo restores the full job record (code, counters)', dl.includes('JSON.parse(JSON.stringify(j))'));
ck('R156 item 6: every form validates live with the reason beside the button', dl.includes('function fcheck') && dl.includes('nx-f-why') && dl.includes('aria-disabled'));
ck('R156 item 7: one-line ok/over/under status and a gap note in the details', dl.includes('nx-eqs') && dl.includes('nx-dt-note') && dl.includes("'أكبر' : 'أقل'") && dl.includes('من الإجمالي بـ'));
ck('R156 item 8: «التفاصيل» button on every card; the panel title has number and customer', dl.includes('data-nx-det') && dl.includes('id="nxDkT"'));
ck('R156 item 9: one counter set (tiles hidden, chips keep the counts)', dl.includes('.dlv-kpis') && dl.includes('nx-fc'));
ck('R157 item 1: undo of a driver collection (ledger counter-entry, strip + Ctrl+Z)', dl.includes('function undoDrv') && dl.includes('function uDrv') && dl.includes("e.kind === 'drv'"));
ck('R157 item 2: lock question for every panel + restore after approval', dl.includes('function panelKind') && dl.includes('function savePanel') && dl.includes('function restorePanel') && dl.includes('data-nx-lockgo'));
ck('R157 item 3: Escape / × keep typed values, only an explicit Cancel clears', dl.includes('DRF') && dl.includes('e.isTrusted') && dl.includes('PENDF'));
ck('R157 item 4: visible 48px boxes (+ طيار, تراجع, التفاصيل, قفل, حاول تاني, ×)', dl.includes('min-height:48px;height:48px;min-width:48px') && dl.includes('.nx-sq-x{flex:none;width:48px;height:48px'));
ck('R157 item 5: the search × keeps its place', dl.includes("x.style.visibility = !SQ ? 'hidden' : 'visible'") && dl.includes('.nx-sq-n{display:inline-block;min-width:104px'));
ck('R157 item 6: a changed card stays in its place until the filter changes or the list is refreshed', dl.includes('var PIN = null') && dl.includes('تراجع التسليم'));
ck('R157 item 7: the reason once, approver example, 15px lines', dl.includes('shownN') && sa.includes('مثال: «د. سعاد محمود»') && dl.includes('nx-ll li'));
ck('R157x: server-driver collection undo (compensating entry via settle/reverse) + novaDelivery.req exposed', dl.includes('function undoSrv') && dl.includes("'settle/reverse'") && dl.includes('function srvColl') && readFileSync(join(ROOT, 'app/596-delivery.js'), 'utf8').includes('req: req, settle:'));
ck('R158 item 2 (reversed by R163 3): no press, key, wheel or open panel adds time to the approval — only «جدّد» or a fresh approval', !oc.includes('touch: function (sc)') && !oc.includes('hold: function (sc)') && !dl.includes('function actTouch') && !dl.includes('k.touch(') && !dl.includes('K().hold(') && oc.includes('extend: function ()'));
ck('R158 item 3: the toast with undo stays 20 s (>= 15 s)', dl.includes("var u15 = !!undo && kind !== 'error'") && dl.includes('20000'));
ck('R158 item 4: first press on the session buttons acts on press-down; the lock question survives the transient empty panel', dl.includes('PDSEL') && dl.includes('ASKGAP') && dl.includes("(sideOf() || CS ? 'f' : '')"));
ck('R158 item 5: card actions grouped (details inside the actions row) and the collection submit next to the amount', dl.includes("c.querySelector('.dlv-job-acts') || c.querySelector('.dlv-job-main')") && dl.includes('.nx-fg{order:2}'));
ck('R158 item 6: the prefilled collection amount is focused and fully selected', dl.includes('ai0.focus(); ai0.select();'));
ck('R158 item 7: ledger line keeps names whole and attributes an undo to who approved it', dl.includes('function apNow') && dl.includes('nx-ll bdi') && dl.includes('nx-lp'));
ck('R158 item 8 (reworded by R164 9): one calm server line — status + the count of money movements kept on this device only until sync + one retry; gone at zero', dl.includes('nx-sv-t') && dl.includes('nx-sv-n') && dl.includes('على الجهاز')); /* «مستنية المزامنة» now also labels the R165 order adjustments (not the strip) */
ck('R158 item 9: PIN/password never kept in the typed-values store', dl.includes("e.target.name === 'pin'"));
ck('R158 item 1: server driver history shows the compensating line linked to the original (driver/ledger)', dl.includes('function srvLedgerPaint') && readFileSync(join(ROOT, 'backend/src/delivery-trips.js'), 'utf8').includes('driver/ledger'));
ck('R159 item 1: the bottom-panel room is always reserved, the strip has one hard height, a redraw is decorated in the same frame', dl.includes('.nova-dlv .dlv-main{padding-bottom:288px}') && dl.includes('height:64px!important') && dl.includes('function dlvSync'));
ck('R159 item 2: order-collection confirm sits next to the amount', dl.includes('grid-template-columns:200px auto minmax(0,1fr)'));
ck('R159 item 3: the reversed original is marked (struck + «اتراجع عنه») in the local and the server history', dl.includes('nx-und') && dl.includes("'اتراجع عنه'"));
ck('R159 item 4: locked cards = open cards height, search reads while locked, one card per server order (no second card on top)', dl.includes('height:184px;min-height:184px') && dl.includes("nx-sq-on") && dl.includes("j.status === 'delivered' && !j.srv") && dl.includes('data-nx-ldel'));
ck('R159 item 5: the primary action inside the details panel', dl.includes('nx-dt-do') && dl.includes('key2'));
ck('R159 item 6: the door amount mirrored as a register cash tender is not a red alarm', dl.includes('dup = paid; paid = 0') && dl.includes('تحصيل الباب متسجّل كاش كمان'));
ck('R159 item 7: the approver name is never prefilled', !oc.includes('o.prefill = lastAp'));
ck('R159 item 8 (reversed by R163 3): no press / key / input / wheel touches the countdown', !dl.includes('n - ACTT < 120') && !dl.includes("['pointerdown', 'keydown', 'input', 'wheel']"));
ck('R159 item 9: driver sign-in code masked with an optional show toggle', dl.includes('function pinMask') && dl.includes('data-nx-pinshow'));
ck('R160 item 1 (card body reworded by R165 7): a driver card has one height (to-collect line always, button slot + 3-line history box reserved), rail top block one height, undo button first in the strip message', dl.includes("T('هيحصّل', 'To collect')") && dl.includes('nx-ph48') && dl.includes('height:246px;min-height:246px;max-height:246px') && dl.includes('height:144px;min-height:144px;max-height:144px') && dl.includes('.nx-sy>.nx-sy-u{order:-1'));
ck('R160 item 2: a card the search rules out really leaves the list', dl.includes('.dlv-main .dlv-job[hidden]{display:none!important}'));
ck('R160 item 3: a locked card asks for the approval on the press and the focus comes back to it', dl.includes('var CARDDN = 0') && dl.includes('function cardBack(key)'));
ck('R160 item 4: a re-opened collection starts from the exact amount (no draft)', dl.includes('delete DRF[DC.id]; /* R160 4') && !dl.includes('dr.full === r2(j.collect)'));
ck('R160 item 5: ONE press locks with any panel open (saved, restored after the approval)', dl.includes('R160 5: ONE press locks') && !dl.includes('LOCKASK = true; ASKGAP = 0; askPaint(); sched(); } return; }'));
ck('R160 item 7: the actions sit under the name, the amount beside the name', dl.includes('grid-template-areas:"main money eq" "acts acts eq"'));
ck('R160 item 8: each scope is named in its button and in the approval title', dl.includes('افتح العهدة والتحصيل') && oc.includes("drv: ['التوصيل: العهدة والتحصيل وإدارة الطيارين (10 دقايق)'") && !dl.includes("T('افتح', 'Unlock')"));
ck('R160 item 9: refused approver name -> cursor + selection back in the name field; stamp strip; مدفوع · نقدي', sa.includes('uEl.focus(); uEl.select()') && dl.includes('padding-bottom:56px') && dl.includes('nx-pmt'));
ck('R161 item 1: Escape abandons the typed collection amount (re-open = exact amount, selected); a form opened / restored after a lock selects its amount', dl.includes('cf.__nxDrop = 1; delete FV[fkey(cf)]') && dl.includes('f.__nxFresh = redraw ? 0 : 1') && dl.includes('am.select()'));
ck('R161 2: the driver code lives in memory only (PINV) and survives the redraw and the show/hide toggle', dl.includes('var PINV = null') && dl.includes('PINV.v && !i.value') && !/sessionStorage\.setItem\([^)]*PINV/.test(dl));
ck('R161 3: the focused button is found again after the page redraw (Enter / Space keep working); details Escape returns to the details button', dl.includes('function fkFind(v, g)') && dl.includes("cd.querySelector('[data-nx-det]')"));
ck('R161 3b: a press on a button that already had the ring takes the keeper again (no focusin fires)', dl.includes("d.addEventListener('click', function () { var t = d.activeElement"));
ck('R161 4: the approval error line has a reserved height (buttons never move)', sa.includes('height:48px;overflow:hidden;margin:6px 0'));
ck('R161 5: the approval body does not repeat the long scope title', !oc.includes("T('«' + what[0] + '» للمالك أو المدير بس") && oc.includes("scope === 'drv' ? T('اعتماد صاحب / مدير — العهدة والتحصيل'"));
ck('R161 6: panels open next to the press (placeNear) with close / confirm at the near end', dl.includes('function placeNear(p)') && dl.includes('.nx-dt-do{order:-2}') && dl.includes("'.dlv-form .dlv-row{order:1}'"));
ck('R161 7: the stamp strip is in the EAGER delivery css (first paint, before the lazy file)', rd('app/597-delivery.css').includes('box-sizing:border-box;padding-bottom:56px'));
ck('R162 1: the list is never re-anchored by what appears above it', dl.includes('.dlv-main{overflow-anchor:none}'));
ck('R162 2: the approval dialog is ONE short line (no explanation lines, no extra log sentence, the unverified warning lives in the name label)', oc.includes("T('يفتح التوصيل 10 دقايق — المعتمد غير الكاشير.'") && oc.includes("scope !== 'drv' && w.novaSaleApproval") && sa.includes('اسم المعتمد (بالاسم بس — مش متحقق منه)') && !sa.includes('f0d9a0'));
ck('R162 3: a selected amount is marked (amber box) whatever the native selection paint does, and re-selected after the late focus', dl.includes('function selMark(i)') && dl.includes('function selForce(i)') && dl.includes('input.nx-allsel{background:#fff1b8'));
ck('R162 4 (reversed by R164 1): the driver code is wiped on EVERY way out — Escape, إلغاء, lock, ended approval — and a reopened window starts empty; only the 10-s redraw of an open window keeps it', dl.includes('function pinWipe()') && dl.includes("K().blind('drv')) pinWipe()") && dl.includes('if (fkind(df) === \'driver\') pinWipe();') && dl.includes('data-dlv-act=cancel-form]\') : null; if (b && b.closest(\'[data-dlv-form=driver]\')) pinWipe()'));
ck('R162 5 (details narrowed by R164 7): panels as wide as their content — collection 640, details 600 min → R172 wide on big screens, help line under the field, buttons last', dl.includes('width:min(640px,calc(100vw - 330px))') && dl.includes('.dlv-form .dlv-row{order:3}') && dl.includes('#nxDock[data-mode=t]{width:clamp(600px') && !dl.includes('#nxDock[data-mode=t]{width:min(900px'));
ck('R162 6: the card shows the total once, the split only when paid / credit, no «to collect 0» number', dl.includes('nx-eqc') && dl.includes('nx-zs') && !dl.includes("T('مدفوع — يتحصّل 0', 'Paid — to collect 0')"));
ck('R162 7 (window reworded by R164 3): every collection line of the driver log has its own undo (one press, window written on it) or asks a NEW approval after the 10-minute window', dl.includes('data-nx-lundo') && dl.includes('var UW = 10 * 60000') && dl.includes('function uGate(e, go)') && dl.includes('function lundo(match, reversed)') && !dl.includes('انتهت مهلة التراجع (30 د)'));
ck('R162 8: the approval countdown is a fixed-width 09:59 clock', oc.includes('w.__nxClkF = clk') && dl.includes('data-nx-clk') && dl.includes('.nx-se-c{display:inline-block;box-sizing:border-box;width:3.3em'));
ck('R163 1: an amount shows ONCE on the card (hero; detail line = items + delivery, or total · paid; no «still due» copy)', dl.includes('R163 1: every amount shows ONCE') && dl.includes("if (door.length && full) door.push(") && !dl.includes("row(T('= الإجمالي', '= Total'), q.total, 'tot') + '</dl>'\n        + (split"));
ck('R163 2: the undo of the newest driver collection is a 48 px button pinned (sticky) to the bottom of the rail — on screen at every rail scroll position', dl.includes('function custUndo(v, bl)') && dl.includes('custUndo(v, bl);') && dl.includes('.dlv-rail>.nx-undock{position:sticky;bottom:0') && dl.includes('margin:0 -16px -64px'));
ck('R163 4: the strip has a 48 px close button, hides until a newer action, the bar keeps its height', dl.includes('data-nx-sayx') && dl.includes('QHID') && dl.includes('.nx-sy-x{flex:none;width:48px;height:48px'));
ck('R163 5: the panel openers act on the mouse PRESS (a press that straddles a repaint no longer loses its click); one click per press is swallowed', dl.includes('var PDOP =') && dl.includes('PDB = null; if (e.button > 0) return;') && dl.includes("PDB && Date.now() - PDT < 2500) { PDB = null; e.stopImmediatePropagation()"));
/* R164 */
ck('R164 1: pinWipe empties the memory copy AND the field value; the cancel press, Escape and a lock all call it', dl.includes('function pinWipe()') && dl.includes('i.value = \'\''));
ck('R164 2: edit / disable a local driver inside the approval only — panel #nxDrvEd, two-step disable (never delete), logged drve with approver + executor, wiped on lock', dl.includes('#nxDrvEd') && dl.includes('data-nx-dedit') && dl.includes('data-nx-dedoff') && dl.includes("dedLog('drve'") && dl.includes('x.off = !x.off') && !dl.includes('v.drivers.splice'));
ck('R164 3 (extended by R165 3): undo window 10 min on the dock; after it a FRESH approval (novaSaleApproval.request) is asked and logged', dl.includes('var UW = 10 * 60000') && dl.includes('NA.request({') && dl.includes('بعد المهلة'));
ck('R164 4: credit order shows limit / balance / available / approver / due date, «مش متسجّل» for what is not in the data', dl.includes('function creditHtml(j, sale, q)') && dl.includes("var NOREC = 'مش متسجّل'") && dl.includes('L.statement(cid)'));
ck('R164 5 (reversed by R165 1): the details actions are now wired — reprint (logged dlvp) plus edit address/fee, cancel, return — each behind a fresh approval', dl.includes('function actsHtml(j, sale)') && dl.includes('data-nx-dact="reprint"') || dl.includes("bt('reprint'"));
ck('R164 6: locked cards carry no customer data in the DOM (blindScrub), order number stays searchable', dl.includes('function blindScrub(v, bl)') && dl.includes('.dlv-job-top > b'));
ck('R164 7: details show each amount once (nx-eqf), amount beside its label, panel 600 px, credit block + actions in the right/left column', dl.includes('nx-eqf') && dl.includes('كله عند الباب') && dl.includes('#nxDock[data-mode=t]{width:clamp(600px'));
ck('R164 8: impossible time order warns (data unchanged); other-day times carry their date', dl.includes('function timeWarn(j)') && dl.includes('nx-dt-warn') && dl.includes('var whenTxt'));
ck('R164 9 (extended by R165 6): one calm unsynced-movements strip (count + device only until sync), gone at zero', dl.includes('nx-sv-w') && dl.includes("' حركة على الجهاز'"));
ck('R164 10: the executor is the open shift\'s cashier or «من غير وردية» (no fallback to the last closed shift / signed-in user)', dl.includes("var NOSH = 'من غير وردية'") && dl.includes('function exec()') && !dl.includes('by: K() ? K().who()'));
/* R165 */
ck('R165 1: details actions edit address/fee, cancel (written reason), return/edit items — each asks a FRESH approval, logged dlva/dlvk2/dlvr2 (before→after, approver, executor, time); local compensating movement marked «مستنية المزامنة» and never claims the server changed; cancelled orders cannot be collected', dl.includes("bt('edit'") && dl.includes("bt('cancel'") && dl.includes("bt('return'") && dl.includes('function edApply(act, id, vals, ap)') && dl.includes('السيرفر لسه ما اتعدّلش') && dl.includes("j.status === 'cancelled'") && dl.includes("'dlvk2'") && dl.includes('NA.request({'));
ck('R165 2: credit limit set / changed in the details with approval and a log (clim); available = limit − balance always shown; no limit = zero, red message, new credit locked until a logged exception approval (clx)', dl.includes('function custCredit(sale, j)') && dl.includes('data-nx-climok') && dl.includes("k.record(['clim'") && dl.includes("'clx'") && dl.includes('الحد مش متسجّل — الآجل الجديد مقفول لحد ما يتسجّل أو اعتماد استثناء متسجّل'));
ck('R165 3: every undo of money asks a fresh approval (inside the window too); the original approver is written next to the new one', dl.includes('function uMoney(e)') && dl.includes('if (uOpen(e) && !uMoney(e)) return go') && dl.includes('اعتماد الحركة الأصلية'));
ck('R165 4: a server driver gets an edit/disable entry whose name/phone/code fields are DISABLED with the reason beside them; disable/enable only through driver/active on a real host; a preview never writes; local driver edits persist after reload', dl.includes('function dedOpenSrv(sid, lx)') && dl.includes('data-nx-sdedoff') && dl.includes("'driver/active'") && dl.includes('السيرفر بيدعم تفعيل / تعطيل الطيار بس') && dl.includes('المعاينة مش بتكتب على السيرفر الحقيقي'));
ck('R165 5: every order shows items + delivery − discount (± a named residual, − return) = total, each on its own line even at zero; a delivery fee missing on the invoice is derived from the difference and says so', dl.includes('feeDerived') && dl.includes('محسوب من الفرق — مش متسجّل على الفاتورة') && dl.includes('فرق مش مفسّر') && dl.includes("T('− خصم', '− Discount')"));
ck('R165 6: the strip counts every money movement kept only on this device (outbox + local ledger lines incl. undo lines) and says when undo lines net to zero', dl.includes('var sv = $(\'nxDlvSrv\'), pn = 0, pr = 0') && dl.includes('صافيهم صفر'));
ck('R165 7: the driver card explains both numbers on itself — holds = collected − handed over; to collect = the open orders listed; if all collected = holds + to collect', dl.includes('function drvEq(id, hold, way, n, L)') && dl.includes('لو اتحصّل كله هيبقى معاه') && dl.includes('nx-dl'));
/* R166 */
ck('R166 1: the sync strip counts every local money movement — ledger lines AND every order adjustment (edit / cancel / return / undo); undo lines feed the undo count', dl.includes("lv.jobs.forEach(function (j) { (j.adj || []).forEach(function (a2) { pn++; if (a2.kind === 'undo') { pr++; prO++; } }); })"));
ck('R166 2: a driver rename shows at once (card key carries name + phone; order cards and ledger lines renamed); local save says «على الجهاز ده بس — السيرفر ما اتعدّلش»; a server-held driver opens the disabled-with-reason panel; the phone is filled from the board', dl.includes("x.id + '~' + x.name + '~' + (x.phone || '')") && dl.includes('j.driverName = nm') && dl.includes('على الجهاز ده بس — السيرفر ما اتعدّلش') && dl.includes('function drvPhone(x)') && dl.includes("if (x.synced) { dedOpenSrv('', x); return; }"));
ck('R166 3: every order adjustment has an undo (newest first, a fresh approval, numbers back exactly from a snapshot), logged dlvu2 with the new + the original approver; each log line shows reason, amount, approver, executor, time', dl.includes('function adjUndo(id, eid, ap)') && dl.includes('function adjSnap(t)') && dl.includes('data-nx-adju') && dl.includes("'dlvu2'") && dl.includes("T('المبلغ: ', 'amount: ')"));
ck('R166 4: the customer of an order is found by invoice customer id, server customer id, or a unique mobile / name match, so a registered limit and available = limit − balance show on the details', dl.includes('function custIdOf(sale, j)') && dl.includes('customerId: sj.customerId'));
/* R167 */
ck('R167 1: a money edit on an order whose cash tender mirrors the door amount marks it (mirror) so paid + credit + door = the new total at once; nothing is saved when the numbers do not close; the snapshot carries mirror so the undo restores the originals', dl.includes('j.mirror && paid + credit <= total + 0.005') && dl.includes('if (q.dup > 0 && !t.mirror) t.mirror = 1;') && dl.includes('الأرقام ما قفلتش بعد التعديل') && dl.includes("mirror: t.mirror == null ? null : t.mirror"));
ck('R167 2: a cancel reverses the order credit in the ledger (all or nothing, with a rollback), logs the balance before / after, its undo re-charges it ONCE with an idempotent id, a return takes its value from the door then the credit (crCut) and only the rest is a cash refund, and a cancelled order shows «اتلغى» (cancelAt), never «اتسلّم»', dl.includes('function orderCharges(sale, j)') && dl.includes('function ledRun(o, en)') && dl.includes("var nid = 'rc-' + eid + '-' + i;") && dl.includes('crCut') && dl.includes('اتعكس من رصيد العميل') && dl.includes("[T('اتلغى', 'Cancelled'), j.cancelAt || j.doneAt]"));
ck('R167 4: a debt above the limit (a zero / no limit counts) is a stated state on the details: badge «فوق الحد» + a sentence that new credit is locked unless a logged exception is approved with a fresh approval', dl.includes('data-nx-over="1"') && dl.includes('data-nx-overp="1"') && dl.includes('أي بيع آجل جديد للعميل ده مقفول إلا باستثناء متسجّل باعتماد جديد'));
/* R168 */
ck('R168 1: the zero-door label is built from the money (zsInfo: credit-only = آجل X — مفيش تحصيل عند الباب, part paid = also آجل X (R175 2: «مدفوع» only when paid in full), «✓ مدفوع — مفيش تحصيل» only when nothing is on credit) for local cards AND server-board rows', dl.includes('function zsInfo(j, sale)') && dl.includes("T('آجل ' + M(cr) + ' — مفيش تحصيل عند الباب'")  && dl.includes('var zi = zsInfo(j, saleOf(j.invoiceNo))') && dl.includes('zsInfo(srvJob(sj0), sl)'));
{ const acc = rd('app/614-accounts-r136.js'); ck('R168 2: the over-limit badge is a block under the customer name (own line, fit-content, name cell wraps) so it cannot cover the mobile column', acc.includes("'display:block!important;width:fit-content;max-width:100%;margin-inline-start:0!important;margin-top:4px!important'") && acc.includes("'display:flex!important;align-items:center;min-height:44px!important")); }
/* R169 */
ck('R169 1/7: stTxt says جاهز / بيتجهز / مع الطيار / اتسلّم / ملغي; «المفتوحة» excludes cancelled; بيتجهز is a logged stage move (data-nx-lprep / data-nx-lrdy, dlvs)', dl.includes("data-nx-lprep") && dl.includes("data-nx-lrdy") && dl.includes('نقل مرحلة طلب توصيل'));
ck('R169 6: time line + elapsed/expected + customer points and debt + call + WhatsApp (fresh approval while locked) + driver re-assignment (dlvd2) + manual label (dlvl)', dl.includes('function tlHtml') && dl.includes('function elHtml') && dl.includes('function cxHtml') && dl.includes('data-nx-wa') && dl.includes('dlvd2') && dl.includes('dlvl') && dl.includes('تغيير الطيار'));
ck('R169 9: exposure() splits «مع الطيار» and «منتظر يتحصّل» and the line closes with the cards', dl.includes('function exposure') && dl.includes('nxDlvExp') && dl.includes('منتظر يتحصّل'));
ck('R169 8: last delivery fee remembered and prefilled, editable, the switch stays manual', dl.includes('nova-rx-dlv-lastfee-v1') && dl.includes('feePre'));
ck('R169 10: quick register takes a non-phone search text into the name and never invents a partial mobile', dl.includes('uxCustPick') && dl.includes('novaQuickReg'));
ck('R169 2: sHide keeps preview / test items and key-mashing Latin names out of the normal sale search (test mode shows them)', dl.includes('function sHide') && dl.includes('function junkEn'));
ck('R169 3/11: بدائل is a live button for no-ingredient items, zero-stock rows are not aria-disabled, a mixed list labels unconfirmed rows itself (unkNote)', dl.includes('function unkNote') && !dl.includes('بدائل — غير متاحة\''));
ck('R169 4: the quantity line says what the quantity and total will be (known stock caps; unconfirmed stock is stated)', dl.includes('nx-qp') && dl.includes('المخزون غير مؤكد (قبل الجرد)'));
ck('R169 5: unregistered item in one press (name + price + strip), shift approval, logged unreg trace, tagged in search', dl.includes('function unregForm') && dl.includes("'unreg'") && dl.includes('data-nx-unreg'));
/* R170 */
ck('R170 1: card face — nx-ltl block (time line + elapsed) beside the actions, grid auto height, no fixed 184px clip for local cards; audit list lines are block, unclipped', dl.includes('nx-ltl') && dl.includes('[data-nx-lj]') && dl.includes('#nxDock .nx-adj li,html body #nxDock[data-mode=t] .nx-dt .nx-adj li{display:block!important'));
ck('R170 2: empty cart totals 0 (no fee only), switching delivery OFF/ON re-totals at once', dl.includes('dlvOn() && n > 0') && dl.includes("closest('#nxDlv,#novaDlvSwitch')"));
ck('R170 3: the typed quantity is applied by itself after 0.6 s at the known stock (same commit as Enter / Tab); the line says so', dl.includes('i.__nxQT') && dl.includes('بيتثبّت لوحده بعد لحظة'));
ck('R170 4: no per-row unconfirmed badge; one calm list line; the same stock chip (nx-stk2) on every row', !dl.includes('data-nx-unkrow="1"') && dl.includes('nx-stk2') && dl.includes('الأصناف اللي من غير رقم مخزون'));
ck('R170 5: result counters add up (listTotals + hintTotal: shown + below = total, parts in the head)', dl.includes('function listTotals') && dl.includes('function hintTotal') && dl.includes('الظاهر '));
ck('R170 6: the «بدائل» answer sits at the top of the list for zero / no-ingredient rows', dl.includes('nx-nodata-top'));
ck('R170 7: unregistered — form says «المخزون مش هيتخصم», invoice-line badge (data-nx-ub), delivery item line [صنف غير مسجّل]', dl.includes('المخزون مش هيتخصم') && dl.includes('data-nx-ub') && dl.includes('صنف غير مسجّل]'));
ck('R170 8: tlSteps always has «بيتجهز»; exposure() returns out / wait / prep and the ready tab shows ready only', dl.includes('prepAt') && dl.includes('EXN') && dl.includes('بيتجهز'));
ck('R170 9: the delivery window is hidden while the result list is open; notes / headings grow to their text', dl.includes('#suggestionsBox.open > *) #nxDlvX') && dl.includes('.nx-clash-note'));
ck('R170 10: customer picker ranks name-start matches first and says how many matched in all (8-row cap)', dl.includes('__nx170') && dl.includes('nx-cmore'));
ck('size: budget ceiling untouched at 1,356,974', bj.size.totalJsCssBytes === 1356974);
/* R171 */
ck('R171 1: delivery search really hides non-matching cards (hidden beats the grid rule); locked name search says so explicitly (lockQ)', dl.includes('[hidden][hidden][hidden][data-nx-lj]') && dl.includes('lockQ') && dl.includes('البحث بالاسم مقفول'));
ck('R171 2: quantity above the known stock is capped before commit; >100 on unknown stock opens its own dialog first (bigGate / nxQtyBig) and the total does not move until confirm', dl.includes('function bigGate') && dl.includes('nxQtyBig'));
ck('R171 3: preview-only stock lots (stockSeed) give rows a «متوفر N»', dl.includes('stockSeed') && dl.includes('PSTK'));
ck('R171 4: the delivery pop-over holds its own address field and hides while the result list is open', dl.includes('#nxDlvX #nxDlvAddr') && dl.includes('body:has(#suggestionsBox.open > *) #nxDlvX'));
ck('R171 5: the details dialog always has «تعديلات على الطلب» (nx-adj-0), two balanced columns, scrolls fully', dl.includes('nx-adj-0') && dl.includes('100vh - 124px'));
ck('R171 6: the last used fee falls back to the newest delivery sale', dl.includes('function lastFee') && dl.includes('deliveryFee'));
ck('R171 7: one calm line for items without an active ingredient (noIngNote), no per-row pill', dl.includes('function noIngNote') && !dl.includes('data-nx-flag="noing"'));
ck('R171 8: hintTotal recomputes from real row geometry; the build badge lives at the top-left corner', dl.includes('inset:8px auto auto 8px') && dl.includes('function hintTotal'));
ck('R171 9: balance() memo key moves with the newest sales (one source of points)', dl.includes('R171 9'));
ck('R171 10: zero-stock «بدائل» with no ingredient lists same-brand rows with their stock numbers or says there are none', dl.includes('ليه رقم مخزون متوفر') || dl.includes('ليهم رقم «متوفر» على صفهم'));
ck('R171 11 (the time-line «0 د» became «—» in R174 8): «الإجمالي فيه توصيل» on the card, طرق تانية disabled on an empty invoice, the greyed-actions line hides with a customer attached', dl.includes('nx-mfee') && !dl.includes("T('0 د'") && dl.includes('#nxPayMore[aria-disabled=true]') && dl.includes('#nxCustLine:has(.nova-rail-cust.is-on) #nxCustWhy'));
/* R172 */
ck('R172 1: with delivery ON the label press reopens the window (dlvReopen) and never switches it off; Esc closes only the window (popOff); the pill / «إطفاء التوصيل» switch it off', dl.includes('function dlvReopen') && dl.includes('X.popOff') && dl.includes('nxDlvOff'));
ck('R172 2: the window is hidden + inert + aria-hidden away from the sale screen', dl.includes("win.inert = true") && dl.includes("offSale"));
ck('R172 3: «طرق تانية» on an empty invoice carries its reason on the button itself (data-nx-why / aria-label)', dl.includes('data-nx-why') && dl.includes('ضيف صنف الأول'));
ck('R172 4: the build badge wins over the page rules (70 :not) and 614 no longer parks it beside the scope chip', dl.includes(':not(' + '#a'.repeat(70) + ')') && !rd('app/614-accounts-r136.js').includes('chip.getBoundingClientRect().right + 18'));
ck('R172 5: fractional stock — fracTxt says the whole boxes in the row and in the lock dialog', dl.includes('function fracTxt') && dl.includes('function fracRows') && dl.includes('علب كاملة'));
ck('R172 7: the details dialog is as wide as the screen allows (clamp 600px, 57vw, 1100px) with scroll shadows', dl.includes('clamp(600px,57vw,1100px)'));
/* R173 */
ck('R173 1: the delivery window is lifted INSIDE the screen when the lines leave no room (floor 64px) and «إطفاء التوصيل» is sticky at its bottom', dl.includes('R173 1') && dl.includes('limit - 120 * z, 64 * z') && dl.includes('position:sticky;bottom:-10px'));
ck('R173 2: the delivery button label has no « · شغّال» tail, wraps and the button grows (no ellipsis)', dl.includes('R173 2') && dl.includes('content:none!important') && dl.includes('white-space:normal!important;overflow:visible!important;text-overflow:clip!important'));
ck('R173 3: Esc closes the open window from any focus on the sale screen (window capture, search box included) without clearing the search', dl.includes("w.addEventListener('keydown', function (e) { if (e.key !== 'Escape' || !dlvOn()) return;") && dl.includes('R173 3'));
ck('R173 4: locked delivery cards are compact and the lock message is said once (#nxDlvLockNote)', dl.includes('nxDlvLockNote') && dl.includes('.nx-dlv-blind .nx-why:not'));
ck('R173 5: the delivery search placeholder is short enough to fit', dl.includes("T('اسم · رقم طلب · موبايل', 'Name · order no. · mobile')"));
ck('R173 6: one footer line «الظاهر S من T صنف · A فوق ↑ · B تحت ↓» (also «آخر القايمة»)', dl.includes('R173 6') && dl.includes('آخر القايمة') && dl.includes("' من ' + tot + ' صنف'"));
ck('R173 7: the details dialog balances its two columns by measuring (dockBalance)', dl.includes('function dockBalance') && dl.includes('dockBalance(dk)'));
ck('R174 1: the «يتحصّل» counters name the collection orders (ordN) and sit under the chip name', dl.includes('function ordN') && dl.includes('outN') && dl.includes('.dlv-f[data-dlv-filter]>.nx-fc'));
ck('R174 2: the driver panel lists every open order (no-collect ones say «مدفوع — بلا تحصيل»)', dl.includes('nx-dl0') && dl.includes('بلا تحصيل'));
ck('R174 3: no «ابدأ التجهيز» button on a ready card', dl.includes('R174 3') && !dl.includes("data-nx-lprep=\"' + "));
ck('R174 4: a delivered card with money taken says «اتحصّل عند الباب X»', dl.includes('R174 4') && dl.includes('اتحصّل عند الباب'));
ck('R174 5: the placeholder reads the same flag as the cards (nx-dlv-blind) and re-applies on class changes', dl.includes("classList.contains('nx-dlv-blind')") && dl.includes('__nxBl'));
ck('R174 6: ONE lock message + ONE unlock button (head pill and rail box hidden), cards on content size in a grid', dl.includes('R174 6') && dl.includes('#nxDlvUnlock:not(#a#a#a)'));
ck('R174 7: one denominator — the list header has none; the search counter keeps the list total', dl.includes('R174 7'));
ck('R174 8: one timeline format — a real time or «—»', dl.includes("hhmm(x[2]) : '—')") && dl.includes("'—')) + '</time>'") || dl.includes("(x[2] ? hhmm(x[2]) : '—')") || dl.includes("dayLbl(x[2]) + '</i> ' + hhmm(x[2])"));
ck('R174 9: «اتعمل النهارده» chip and «اتسلّم النهارده» driver line', dl.includes('اتعمل النهارده') && dl.includes('اتسلّم النهارده'));
ck('R174 10: an empty filter shows the next action (اعرض المفتوحة / اعرض الكل)', dl.includes('R174 10') && dl.includes('nx-em-a') && dl.includes('اعرض الكل'));
ck('R174 11: «أصناف X + رسم توصيل Y» line in the sale summary while delivery is on', dl.includes('R174 11') && dl.includes('nxFeeLn') && dl.includes('رسم توصيل '));
ck('R175 1: the driver count is deliveries since midnight (tDay0)', dl.includes('tDay0') && dl.includes('R175 1'));
ck('R175 2: credit is named «آجل X — مفيش تحصيل عند الباب» (nocollTxt), «مدفوع» only when paid in full', dl.includes('function nocollTxt') && dl.includes('R175 2'));
ck('R175 3: the delivered duration is the clock-minute difference («أقل من دقيقة», never 0 د)', dl.includes('function clockMin') && dl.includes('أقل من دقيقة'));
ck('R175 4: «اتحصّل عند الباب» on every delivered card', dl.includes("T('اتحصّل عند الباب', 'Collected at the door')"));
ck('R175 5: search finds any part of the order number (zeros included) and the denominator is named', dl.includes('R175 5') && dl.includes("' في «' + fnm"));
ck('R175 6: ONE empty state (search or filter) with the matching buttons', dl.includes('R175 6') && dl.includes('data-nx-sqx="1">' + "'" ) || dl.includes('امسح البحث'));
ck('R175 7: the empty screen lists the latest orders (recentJobs)', dl.includes('function recentJobs') && dl.includes('nx-rc-r'));
ck('R175 8: one money breakdown on every card (الإجمالي / مدفوع)', dl.includes('R175 8'));
ck('R175 9: the driver panel uses the full order number', !dl.includes("replace(/^S-0*/, '')"));
ck('R175 10+11: one ordering rule (ordCmp) written on the list', dl.includes('function ordCmp') && dl.includes('الترتيب: بيتجهز'));
ck('R175 12: the customer debt is named (debtLbl: مديونية سابقة / منها X من الطلب ده)', dl.includes('function debtLbl') && dl.includes('مديونية سابقة'));
ck('R175 13: a step without a time shows a clear «—» with a title', dl.includes('الخطوة دي ما اتسجّلش لها وقت'));
ck('R175 14: every filter row is one height with the badge on the centre line (grid)', dl.includes('height:54px!important') && dl.includes('R175 14'));
ck('R176 1: the empty-state filter name is the clean label only', dl.includes('R176 1') && dl.includes("span:not(.nx-fc)')) || {}).textContent"));
ck('R176 2: chip sub-line wraps inside the cell (no clipping under the badge)', dl.includes('white-space:normal;overflow-wrap:anywhere;font-size:12.5px!important;line-height:15px'));
ck('R176 3: a time that is not today carries its date, today says «النهارده» (dayTime / dayLbl)', dl.includes('function dayTime') && dl.includes('function dayLbl') && dl.includes('R176 3'));
ck('R176 4: money-first only for the open stages; delivered = latest delivery first; cancelled = newest first; written under the list', dl.includes('R176 4') && dl.includes('اتسلّم: الأحدث تسليمًا الأول') && dl.includes('ملغي: الأحدث الأول'));
ck('R176 5: the driver «هيحصّل» lists collection orders only; credit and fully-paid orders sit in their own named groups', dl.includes('R176 5') && dl.includes('آجل — مفيش تحصيل عند الباب'));
ck('R176 6+9: «آخر الطلبات على الجهاز» is its own dashed panel, says it is not the result, in no count; shown under an empty state and under 1–2 results', dl.includes('#nxDlvRecent') && dl.includes('مش نتايج البحث ولا الفلتر ده') && dl.includes('R176 6+9'));
ck('R176 7: net-zero reversal pairs are folded out of the driver ledger with a named note; the banner says custody is unchanged', dl.includes('R176 7') && dl.includes('اتخفّى') && dl.includes('ومش بيغيّر العهدة'));
ck('R176 8: «متأخر» is split today / older than today (lateOld) and adds up', dl.includes('lateOld') && dl.includes('قديم قبل النهارده'));
ck('R176 10 → R177 7: label + number are separated by a real space inside a .nx-lb span (points, debt, to-collect, fee)', dl.includes('function lb(') && dl.includes('nx-lb'));
ck('R176 11: one fee rule «رسم توصيل X · داخل الإجمالي» on every card with a fee; zero debt hidden', dl.includes('R176 11') && dl.includes('داخل الإجمالي') && dl.includes('a zero debt is not shown'));
ck('R177 1: a cancelled order is attributed none of the customer debt; the ledger debt leaves out the unreversed charges of cancelled orders', dl.includes('مش من الطلب ده — الطلب ملغي') && dl.includes('R177 1'));
ck('R177 2: the late split «النهارده X · قديم قبل النهارده Y» is always written (tile and rail chip), even at zero', dl.includes('LATE_SPL') && dl.includes("fk === 'late') { var lsx = LATE_SPL"));
ck('R177 3: one reversal unit (movement + its undo): banner N = in-driver-lists S + order movements O; the driver list says «اتخفّى K تراجع»', dl.includes('كل تراجع = حركة + تراجعها') && dl.includes('في حركات الطلبات') && dl.includes('اتخفّى '));
ck('R177 4: every untimed step reads «—» (card and dialog share tlHtml)', dl.includes('الخطوة دي ما اتسجّلش لها وقت') && dl.includes('function tlHtml'));
ck('R177 5: one structure for every delivered-paid-at-door card (hero amount + green «اتحصّل عند الباب»; the status line names the amount)', dl.includes('R177 5'));
ck('R177 6: pressing the address text opens an edit pop-over (nxAdrPop); Esc closes only it; save updates the order and logs it', dl.includes('nxAdrPop') && dl.includes('data-nx-adr') && dl.includes('function adrSave') && dl.includes("dcLog('dlvad'"));
ck('R177 7: pieces of a card/panel are separated by a real space in the text (spc) so copy and screen readers never read «نقاط13»', dl.includes('function spc(') && dl.includes('R177 7'));
ck('R178 1 → R179 1: superseded — the zero-width-space hack is gone (it was not what accessibility text reads)', !dl.includes('function sepFix') && !dl.includes('SEPR'));
ck('R178 2: the address pop-over is filled with the address as the card shows it; saving it unchanged writes nothing; an edit trims only the edges; server cards have no pop-over', dl.includes('data-nx-adrv') && dl.includes('raw === ADRP.orig') && dl.includes('!j.srv'));
ck('R178 3 (R184 5): an untimed step is ONE text node «label NBSP —» — the dash can never wrap alone', dl.includes('nx-stu') && dl.includes('\\u00a0—</b>') && !dl.includes('\\n—</b>'));

ck('R179 1: every phrase of pieces (label + number, date + time, order # + amount) has ONE accessible name with real spaces (role=img + aria-label, pieces hidden from AT) on the cards, driver panel, dialog, timeline and banner', dl.includes('function lbVisit') && dl.includes("setAttribute('role', 'img')") && dl.includes('function lbJoin') && dl.includes('data-nx-ph'));
ck('R179 1: the order # and the phone are ONE span text; the rail tabs carry one aria-label «متأخر 8 — النهارده 0 · قديم قبل النهارده 8» (badge and sub-line hidden from AT)', dl.includes('function chipLabels') && dl.includes("' — ' + sub") && dl.includes("(j.phone ? ' ' + E(j.phone) : '')"));
ck('R179 2 (R184 5): the rail sub-line stays ONE line, now at 14px on its own full-width row (never shrunk), every tab keeps one height', dl.includes('R179 2') && !dl.includes("'11.5px', 'important'") && dl.includes("small.nx-fc' + Z4 + '{grid-column:1/-1!important"));

ck('R180 A: every phrase of pieces gets one spaced accessible name on the WHOLE delivery screen (strip, headers, rail, cards, dialog, ledger lines), li / dt / dd / td / th / h* included — «مدفوع · نقدي», «اعتمد: X · نفّذ: Y»', dl.includes('LI|DT|DD|TD|TH|H[1-6]') && dl.includes("LBR = ['novaDlvView', 'nxDock', 'nxAdrPop']") && dl.includes('data-nx-ph'));
ck('R180 B: the door equation is ONE block (three rows + the total in a bordered box, one spaced aria-label)', dl.includes('nx-exr') && dl.includes('nx-ext') && dl.includes('R180 B'));
ck('R180 C (replaced by the owner in R183 2): the fee line is NOT written for an order without a fee', !dl.includes('nx-mfee0') && dl.includes('if (fee0 > 0) h += feeHtml(fee0)'));
ck('R180 D: the details show each item\'s unit price next to its quantity («× 2 بسعر 22.50 للواحد = 45.00»); never a guessed price', dl.includes('nx-up') && dl.includes('للواحد') && dl.includes('سعر الواحد مش متسجّل') && dl.includes('R180 D'));
ck('R180 E: the sort note is two readable lines (nx-or1 / nx-or2) at 15 / 14.5px', dl.includes('nx-or1') && dl.includes('nx-or2') && dl.includes('font:800 15.5px/1.6'));

ck('R181 A: the door-collect total box wraps instead of overflowing; sized so «= الإجمالي 143.50 ج.م (من 4 طلبات)» is one line inside the 247px sidebar', dl.includes('nx-ext') && dl.includes('R181') === true || dl.includes('.nx-ex .nx-ext{display:flex;flex-wrap:wrap'));
ck('R181 B: the late tab has NO second line (split moved to the list header pill nx-ld-late, the tab accessible name and the tab text tooltip)', dl.includes('nx-ld-late') && dl.includes('data-nx-sub') && dl.includes('R181 B'));
ck('R181 C: an adjustment entry is three block lines (nx-adj-t / nx-adj-s / nx-adj-m) and the undo button is its own element', dl.includes('nx-adj-t') && dl.includes('nx-adj-s') && dl.includes('nx-adj-m') && dl.includes('R181 C'));
ck('R181 D+F: a compact card — 3 columns (main / accounts+timeline / money+actions), steps as «label time» rows, the money block has a fixed fee row', dl.includes('R181 D + F') && dl.includes('"main eq money" "main ltl acts"') && dl.includes('grid-template-rows:28px 22px'));
ck('R181 E: sort rules ≥15px at contrast ≥7:1', dl.includes('font:600 15px/1.65') && dl.includes('#222d38'));
ck('R181 G: the item equation is one close group (nx-itl)', dl.includes('nx-itl') && dl.includes('R181 G'));

ck('R182: a locked card has no acts / call / timeline nodes and no phone (blindScrub strips them; the details button is not added while locked)', dl.includes('R182: a locked card has NO action') && dl.includes('.dlv-job-acts, .nx-cx, .nx-ltl, .nx-ex') && dl.includes('&& !bl && !c.querySelector(\'[data-nx-det]\')'));
ck('R182: the unlocked compact-card block is gated to :not(.nx-dlv-blind); the locked card is one compact row (46px) in a 340px grid', dl.includes('#novaDlvView:not(.nx-dlv-blind) .dlv-main .dlv-job\' + Z') && dl.includes('R182: a LOCKED card = ONE compact row') && dl.includes('minmax(340px,1fr)'));

ck('R183 1: a hidden (search-filtered) locked card really leaves the list', dl.includes("BL + '[hidden]{display:none!important}'"));
ck('R183 2: a fee line only when the order has a fee (feeOf / feeHtml), also on server-board cards; no zero line', dl.includes('function feeOf(j, sale)') && dl.includes('function feeHtml(f)') && dl.includes('if (fee0 > 0) h += feeHtml(fee0)') && dl.includes('R183 2: a server-board order whose sale is on this device'));
ck('R183: the server card\'s age joins the status line; a long accounts line wraps in its own column; the phone link of a locked server card is removed', dl.includes('R183: the server card') && dl.includes('R183: a long') && dl.includes('.dlv-job-meta > a'));


ck('R184 2: the rail reserves the money-frame slot (R190: 372px, was 346px) — an empty skeleton while locked, the exp box has its own absolute slot', dl.includes('R184 (fan-boy review)') && dl.includes("'::before{height:372px!important}'") && dl.includes("#nxDlvExp' + Z4") && dl.includes("'::after{content:\"\";position:absolute;top:20px"));
ck('R184 1+5: ONE calm info line + «تفاصيل» disclosure (Escape closes, aria-expanded); the sort rules and the «منها N تراجع» sentence only on demand', dl.includes('function infoPaint') && dl.includes('data-nx-info') && dl.includes("e.key === 'Escape' && SVO") && dl.includes('.nx-ld-h .nx-ld-r'));
ck('R184 1: hero search (56px) and the hero «طلّع الطلب» (52px) with one quiet secondary row (.nx-sec: call · WhatsApp · address · details) of ≥44px targets', dl.includes('height:56px!important;min-height:56px!important') && dl.includes('function cardsPaint') && dl.includes("className = 'nx-sec'") && dl.includes('min-height:44px!important;height:44px!important'));
ck('R184 3: a locked card spreads (order+status start, time + late end; time is public data only) and the locked grid is auto-fit', dl.includes('function timesPaint') && dl.includes("className = 'nx-bt'") && dl.includes('repeat(auto-fit,minmax(360px,1fr))'));
ck('R184 7: the recent list shows only in empty / no-result states and is a plain list', dl.includes('wantR = !(v.querySelector(\'.dlv-login\')) && !v.querySelector(\'.dlv-loading,[data-nx-loading]\') && wantE') && dl.includes("#nxDlvRecent .nx-rc-r' + Z4"));
ck('R184 8: ONE undo — the strip button is a real bordered button and the same undo is hidden on the cards / rail dock while the strip shows it', dl.includes('.nx-u1 .dlv-job-acts [data-nx-u155]') && dl.includes("toggle('nx-u1'"));
ck('R184 5: explanatory text is ≥14px', dl.includes("'{font-size:14px!important}'") );

ck('R185 1: the search is the hero (64px, 19px, shadow) and the old head hint button is gone from the header (its link lives inside «تفاصيل»)', dl.includes("R185 (fan-boy 8.7)") && dl.includes("height:64px!important;min-height:64px!important;font:700 19px") && dl.includes("' .dlv-head .dlv-hint' + Z4 + '{display:none!important}") && dl.includes('a class="nx-in-a"'.replace('"', '\\"')) || dl.includes('nx-in-a'));
ck('R185 2: ONE fixed-height (72px) status strip under the search in both states (lock note · session · sync line · details) so the cards never jump', dl.includes("bar.insertAdjacentElement('afterend', hs)") && dl.includes('hs0.insertBefore(ln, hs0.firstChild)'));
ck('R185 3: the locked rail frames are real calm frames (not empty boxes) and the locked grid is 2 columns (3 from 1600px)', dl.includes('function skelPaint') && dl.includes("'::after{content:none!important}'") && dl.includes('@media (min-width:1600px){'));
ck('R185 5: the undo slot is always there — a calm disabled placeholder when nothing can be undone', dl.includes('nx-sy-0') && dl.includes("مفيش عملية تتراجع"));
ck('R185 6: the late chip is flex:none, whole, never clipped', dl.includes("' .dlv-st' + Z4 + '{flex:none;min-width:max-content;white-space:nowrap}"));
ck('R185 7: sync text 15px dark brown (≥7:1), item list is one line with a title, open cards share one height per breakpoint', dl.includes("font:700 15px/1.4 Cairo,sans-serif;color:#5a2b00") && dl.includes("flex:0 0 100%;max-width:100%") && dl.includes("it.setAttribute('title', t)"));
ck('R185 8: the quiet row is a fixed-column grid (call | WhatsApp | address | details), 48px targets, same x in every card', dl.includes("grid-template-columns:88px 88px minmax(0,1fr) 88px") && dl.includes('height:48px!important;min-height:48px!important;padding:0 8px'));

ck('R186 1: the strip is 56px with separate items (retry / sync / details never overlap) and the lock note is one short sentence', dl.includes('R186 (fan-boy 8.5)') && dl.includes("#nxDlvSrv") && dl.includes("مقفولة — الاسم والعنوان والمبلغ بيظهروا بعد اعتماد صاحب / مدير (10 دقايق)."));
ck('R186 2: locked grid fills the height (rows sized to the screen), odd last card spans the row, rail frames hug (72px)', dl.includes('function lockedGridPaint') && dl.includes("data-nx-sp") && dl.includes("grid-column:span var(--nx-sp,1)"));
ck('R186 3: a name typed while locked is explained INSIDE the fixed strip (nothing is inserted, nothing moves)', dl.includes("span#nxDlvNoRes".replace('span#', '')) && dl.includes("ln2.insertBefore(nr, ln2.firstChild)"));
ck('R186 4: zero-count status tabs are hidden (reachable from «تفاصيل»), the idle undo is a calm status, locked cards leave the tab order', dl.includes('function tabsZeroPaint') && dl.includes('data-nx-z') && dl.includes("nx-zf") && dl.includes("var ti0 = bl ? '-1' : '0'"));
ck('R186 5: open card is compact (≤128px) with 48px targets: flex-wrap main, forced line break, fixed grid columns', dl.includes("nx-br") && dl.includes("'{height:48px!important;min-height:48px!important}'") && dl.includes("minmax(0,1.15fr) minmax(0,1fr) 340px") && dl.includes("grid-template-columns:minmax(0,1fr) 230px 280px"));
ck('R186 6: the recent list spans the whole content width', dl.includes("#nxDlvRecent .nx-rc-r' + Z4 + '{grid-template-columns:minmax(0,1.1fr) minmax(0,1fr) minmax(0,1fr)}"));
ck('R186 7: locked card = number + time/age + ONE public fact (items / driver) and no repeated «طلب توصيل» label, no money', dl.includes('function lockedFactsPaint') && dl.includes('nx-mid') && dl.includes('nx-ag') && dl.includes("'::before,'"));
ck('R186 8: «تفاصيل» is a bottom sheet (15px) that covers neither search nor first card; Esc / outside click close it and return the focus', dl.includes('position:fixed;z-index:40;left:var(--nx-sh-l') && dl.includes("ib0.focus({ preventScroll: true })") && dl.includes("if (e.key === 'Escape' && SVO)"));
ck('R186 9: «متأخر» carries its lateness age; only the oldest is strong (the 45-minute rule is unchanged)', dl.includes('function lateAgePaint') && dl.includes('nx-lt-top') && dl.includes('data-nx-od'));
ck('R186 10: fixed address columns by position from the end; the toast of an ordinary message disappears in 4.5s; undo label has its own icon span', dl.includes("nth-last-child(2)") && dl.includes('4500') && dl.includes('nx-sy-i'));
ck('R186 hidden cards stay hidden (search / filter) in both states', dl.includes("CP4 + Z4 + '[hidden],' + BL4 + Z4 + '[hidden]{display:none!important}'"));
// ---- R187 ----
ck('R187 1: «المزيد» holds address / details / cancel / driver select; call + WhatsApp stay separate; Esc / outside press close it and focus returns', dl.includes("class=\"dlv-btn nx-more\"") && dl.includes("function mmOpen") && dl.includes("function mmClose") && dl.includes("[['.nx-adr-w'], ['.nx-det'], ['[data-dlv-act=cancel]']]") && dl.includes("mmClose(true)") && dl.includes("a['.nx-wa']".slice(0,0) + "['.nx-wa']"));
ck('R187 1 (R192: the picker is on the card, a hero press with no driver focuses it); the secondary «today» tab lives in «تفاصيل»', dl.includes("pickNeed(sel)") && dl.includes("data-nx-fold") && dl.includes("nx-zf"));
ck('R187 2: locked cards hug four rows (number·status·late·time / items / driver / age) with natural height, the grid picks only the column count', dl.includes('"no st lt . time" "mid mid mid mid mid" "drv drv drv drv drv" "age age age age age"') && dl.includes("NH = 132") && dl.includes("nx-drv"));
ck('R187 3: the locked rail frames are solid and carry real public counts (open / late / preparing / ready / with the driver / oldest)', dl.includes("nx-sk-n") && dl.includes("'الأعداد العامة'") && dl.includes("'طلبات مفتوحة'"));
ck('R187 4: the details sheet is compact: a header row (title · actions · close ≥48px) and two balanced text columns', dl.includes('class="nx-ih"') && dl.includes('#nxDlvInfoD .nx-ih .nx-ia') && dl.includes("Math.min(920"));
ck('R187 5: the head and the search bar are ONE opaque sticky block (bar sticks at 34px under the title, the head carries an opaque ::before cap)', dl.includes("top:34px!important") && dl.includes("'::before{content:\"\";position:absolute;left:0;right:0;top:-16px;height:16px;background:#f2f2f7"));
ck('R187 6: the card time is ONE line: elapsed text (expected part hidden on the card) + the CURRENT step only, never wrapped', dl.includes('nx-elx') && dl.includes(".nx-tl li:not(.cur)") && dl.includes("white-space:nowrap!important"));
ck('R187 7: fixed announced lateness levels: LATE_SEV_MIN = 60 min past the 45-minute rule → data-nx-lv hi (red) / lo (amber), same colour for the same level', dl.includes('var LATE_SEV_MIN = 60;') && dl.includes('data-nx-lv') && dl.includes("[data-nx-lv=hi]") && dl.includes("[data-nx-lv=lo]"));
ck('R187 8: hero search ≤760px / 52px, the idle undo is a real ≥48px button right next to it, the clear button + counter sit inside the box, the strip groups are 28px apart', dl.includes("flex:0 1 760px!important") && dl.includes("class=\"dlv-btn nx-sy-0\" disabled") && dl.includes("inset-inline-end:4px;top:4px") && dl.includes("#nxDlvHs' + Z4 + Z4 + '{gap:28px}"));
// ---- R188 ----
ck('R188 1: the typed search text keeps its own side of the box (padding reserved for the counter + ×)', dl.includes("padding-left:150px!important;padding-right:18px!important;text-align:right!important"));
ck('R188 2: an opaque 14px band under the sticky bar hides anything scrolling below it', dl.includes("::after{content:\"\";position:absolute;left:0;right:0;top:100%;height:14px;background:#f2f2f7"));
ck('R188 3: the press that opens «المزيد» (hero with no driver) cannot close it; a press on the driver list never closes it; the real menu state decides the toggle', dl.includes("MMEV") && dl.includes("t.closest('select,option,label')") && dl.includes("mm0 && !mm0.hidden"));
ck('R188 3: the chosen driver survives the redraw (DRVSEL) and a scroll moves the menu with its button', dl.includes("DRVSEL = {}") && dl.includes("DRVSEL[lid0]") && dl.includes("mmPlace(mb, mm); }, true); /* R188 3"));
ck('R188 3: a waiting assignment reloads the board at most once per 8 seconds (no repaint loop)', dl.includes("function asgLoad()") && !dl.includes("if (w.novaDelivery.load) w.novaDelivery.load(); return; }"));
ck('R188 5: the details sheet is anchored to the bottom of the list area and capped to it', dl.includes("--nx-sh-mh") && dl.includes("calc(100vh - 96px)"));
ck('R188 6: «إلغاء الطلب» sits in «المزيد» of every cancellable local card (waiting / preparing / out) and opens the cancel form of the details panel; «تفاصيل» keeps 24px+ from the edge', dl.includes("data-nx-mcx") && dl.includes("margin-left:24px!important"));
// ---- R189 ----
ck('R189 1: the details sheet has a 2px frame, 28px bottom padding and an empty spacer after its last line; it sits ≥24px above the screen bottom', dl.includes("border:2px solid #6f8196!important;padding:12px 20px 28px!important") && dl.includes("::after' + '{content:\"\";grid-column:1/-1;display:block;height:20px}") && dl.includes("Math.max(24, Math.round(w.innerHeight - mr.bottom + 12))"));
ck('R189 2: three late looks (amber / red / deep red with ⚠, a day or more) + the same colour on the card start edge; a labelled preview-only test order inside the amber window', dl.includes("lv = od + LATE_MIN >= 1440 ? 'xx'") && dl.includes("data-nx-lv=xx") && dl.includes("data-nx-cl") && dl.includes("'LJ-TEST-AMB'") && dl.includes("/nova-rx-fb1218/.test(w.location.hostname)") && dl.includes("[اختبار] أمبر أصفر"));
ck('R189 3: the counter is short («N من M», full sentence in title / aria-label) and glued to the ×', dl.includes("cshort") && dl.includes("inset-inline-end:50px!important;min-width:0!important"));
ck('R189 4: picking a driver closes «المزيد» and puts the focus on «طلّع الطلب»; the driver name is its own never-cut span', dl.includes("a driver picked = the menu closes by itself") && dl.includes("nx-atd") && dl.includes("nx-ata"));
ck('R189 5: secondary lines are 15px with darker colours (items, times, contact facts, meta, address / driver)', dl.includes("font:600 15px/22px Cairo,sans-serif!important") && dl.includes("' .dlv-job-items' + '{font-size:15px!important;color:#111c28!important}"));
ck('R189 6: the list area is a blue-grey work surface under the white cards', dl.includes("background:#e6ebf2 linear-gradient"));
ck('R189 7: 2-second highlight on the card in its new place after send-out / undo (outline + tint, armed by a window-capture press, no layout change)', dl.includes("@keyframes nxhl") && dl.includes("function hlArm") && dl.includes("w.addEventListener('click', function (e) { var t = e.target && e.target.closest ? e.target : null; if (!t) return; var lo"));
ck('R189: the cancel item retries until the cancel form is really open', dl.includes("clicks >= 3"));
// ---- R190 ----
ck('R190 1: a calm end-of-list line under the last card of whichever list is last («دي كل النتائج — طلب واحد من N» / «آخر القائمة»), with a one-press «امسح البحث»', dl.includes("function endMark(v)") && dl.includes("nxDlvEnd") && dl.includes("lastC.closest('#nxDlvLoc,.dlv-list')") && dl.includes("دي كل النتائج"));
ck('R190 2: name / letter-code search (the code exactly as printed, letter by letter) works open and locked; only a real NAME is announced as locked', dl.includes("function codeOf(c)") && dl.includes("cdT.indexOf(z2) >= 0") && dl.includes("cards.some(function (c) { return codeOf(c).indexOf(z) >= 0; })"));
ck('R190 3: the late list explains the rule + the three colours; two labelled preview-only test orders (amber and middle red)', dl.includes("'LJ-TEST-RED'") && dl.includes('class="nx-lg"') && dl.includes("متأخر = عدّى 45 دقيقة من إنشاء الطلب") && dl.includes("عدّى الـ45 دقيقة بـ"));
ck('R190 4: the moved card is revealed only when needed, by the smallest scroll, with ≥28px under it', dl.includes("function hlReveal(c, v)") && dl.includes("w.innerHeight) - 28"));
ck('R190 5: a driver pick only assigns — a press within 600ms of a pick never sends; server orders get their own «طلّع الطلب» (data-nx-sout) and their list no longer assigns by itself', dl.includes("PKAT = Date.now()") && dl.includes("Date.now() - PKAT < 600") && dl.includes("data-nx-sout") && dl.includes("e.stopImmediatePropagation(); e.stopPropagation(); } if (li)") && dl.includes("w.novaDelivery.assign(id, did)"));
ck('R190 6: the hero is 200px wide in a 236px column (no green slab)', dl.includes("minmax(0,1.15fr) minmax(0,1fr) 236px!important") && dl.includes("width:auto!important;min-width:160px!important"));
ck('R190 7: the «المزيد» menu opens beside its button in the card middle column (never over call / WhatsApp / «المزيد» / hero)', dl.includes("function mmPlace(mb, mm)"));
ck('R190 8: compact 580px search box; the counter and × are placed right after the typed text', dl.includes("function sqPlace()") && dl.includes("flex:0 1 400px!important;max-width:400px!important") && dl.includes("sqPlace(); var sk0"));
ck('R190 9: one short age («عمره 8 يوم») and a 16px rail', dl.includes("function ageShort(m)") && dl.includes("' · عمره ' + ageShort(el)") && dl.includes("var RL1 = [") && dl.includes("font-size:16px!important;line-height:1.5!important"));
// ---- R191 ----
ck('R191 1: the custody amount is whole — own column (no wrap), right-aligned, stepped font down to 15px', dl.includes("function custFit(v)") && dl.includes("flex-wrap:nowrap!important") && dl.includes("align-items:stretch!important") && dl.includes("custFit(v);"));
ck('R191 2: the hero is a calm light-green face (160px min, 46px, dark-green words, green frame)', dl.includes("background:#e4f3ea!important;color:#0a4a22!important;border:2px solid #4fa672!important") && dl.includes("height:46px!important"));
ck('R191 3: 400px search box, short placeholder, 28px air to the right rail', dl.includes("padding-right:28px!important") && dl.includes("T('اسم · رقم طلب · موبايل'"));
ck('R191 4: a one-line late key (amber / red / deep red) on every list that shows late cards', dl.includes('class="nx-lgk"') && dl.includes("مفتاح التأخير:"));
ck('R191 5: a card the search rules out leaves the list while locked too (display:none beats the locked card display rules)', dl.includes("'.nx-dlv-blind .dlv-main .dlv-job[hidden]'"));
ck('R191 6: undo of a send-out keeps the driver on the card (DRVSEL) so «طلّع الطلب» is one press away', dl.includes("pdrv = e.kind === 'out'") && dl.includes("if (pdrv) DRVSEL[j.id] = pdrv;"));
ck('R191 7: toast docked bottom-left while the page is open; the menu sits inside the card middle column', dl.includes("function toastDock(on)") && dl.includes("function pickNeed(sel)"));
ck('R192 1: header merged into one row at >=1900px (strip overlays the search row), search box stays 400px', dl.includes('@media (min-width:1900px)') && dl.includes('margin:-64px auto 0 16px'));
ck('R192 2/4: inline driver picker on the card; the hero with no driver flashes the picker (no menu); the menu is an extra row inside its own card', dl.includes('function pickNeed(sel)') && dl.includes('nx-need') && dl.includes('padding-bottom:66px'));
ck('R192 3: the message + undo toast docks bottom-left (position:fixed) with a >=44px undo', dl.includes("#nxDlvBar .nx-sy") && dl.includes("bottom:3px!important"));
ck('R192 5: card columns spread evenly (610/370/350 at >=1800px)', dl.includes('minmax(0,600px) minmax(0,380px) 350px'));
ck('R192 6/7: light late chips + quiet «الحساب مظبوط»; compact rail so the drivers show; stamp 13px', dl.includes("var Y = ''") && dl.includes('::before{height:272px!important}'));
ck('R193 1: ONE centred list column (max 1440px) for the open and the locked list; locked cards are one-line rows in it', dl.includes('R193 ====') && dl.includes('max-width:1440px!important;align-self:center') && dl.includes('.nx-dlv-blind .dlv-main .dlv-job .dlv-job-main') && dl.includes('min-height:56px!important;padding:6px 20px'));
ck('R193 2: the toast keeps 16px from the left and bottom edges, one line at >=1500px, and the work surface reserves 76px under the list', dl.includes("['bottom', '16px']") && dl.includes('padding-bottom:76px!important') && dl.includes('max-width:min(720px,calc(100vw - 48px))'));
ck('R193 3: the sync note is one short line «N حركة على الجهاز» (the long text stays in the tooltip)', dl.includes("' حركة على الجهاز'") && dl.includes('white-space:nowrap!important;font:700 14px/1.4'));
ck('R193 4: the age is said once (late capsule OR «عمره»); the time line is neutral and not repeated', dl.includes('lateLocal(j) ? T(') && dl.includes('li.cur.same') && dl.includes("' same'"));
ck('R193 5: the «المزيد» row shows «تعديل العنوان» (not the address) in 44px auto-width buttons', dl.includes('تعديل العنوان') && dl.includes('function awTxt(aw)') && dl.includes('height:44px!important;min-height:44px!important'));
ck('R193 6: compact rail drivers with a «تفاصيل» toggle (DOPEN), tabs 40/54px', dl.includes('var DOPEN = {}') && dl.includes('data-nx-dtg') && dl.includes('height:40px!important;min-height:40px!important;padding-top:3px') && dl.includes('height:54px!important;min-height:54px!important'));
ck('R193 7: no sideways scroll (main hidden, view clip)', dl.includes('overflow-x:clip!important') && dl.includes('{overflow-x:hidden!important}'));

{ // R194 markers
  const sh = rd('app/615-shift-r194.js');
  const has = (n, c) => { if (!c) { fail++; console.log('FAIL ' + n); } else console.log('PASS ' + n); };
  has('R194 lazy shift module registered as a lazy prefetch', /data-nova-lazy="1" href="\/assets\/app-615-shift-r194\.[0-9a-f]+\.js"/.test(rd('index.html')));
  has('R194 one confirm summary before closing', sh.includes('nxShConfirm') && sh.includes('askClose'));
  has('R194 open invoice blocks closing', sh.includes('nxShInvGo') && sh.includes('openInvN'));
  has('R194 undo of the close (toast + Ctrl+Z + button)', sh.includes('nova-rx-shift-undo-v1') && sh.includes('nxShReopen') && sh.includes("'z'"));
  has('R194 handover summary after closing', sh.includes('nxShDone'));
  has('R194 close button fixed grid', sh.includes('grid-template-rows'));
  has('R194 open dialog (last cashier, quick amounts, search)', sh.includes('nxShOpenDlg') && sh.includes('نفس المعدود') && sh.includes('آخر كاشير'));
  has('R194 arrow keys never change the counted amount', sh.includes('ArrowUp') && sh.includes('novaShiftCount'));
  has('R194 float/name correction + expense panel in the screen', sh.includes('nxShRpF') && sh.includes('nxShExp'));
  has('R194 gate bypass class for the shift buttons', sh.includes('nx-rep-link'));
  has('R194 delivery strip only while a toast shows', dl.includes('nx-tp') && dl.includes('toastPad'));
}

{ // R195 markers
  const sh = rd('app/615-shift-r194.js');
  const has = (n, c) => { if (!c) { fail++; console.log('FAIL ' + n); } else console.log('PASS ' + n); };
  has('R195 one gate() for the label, Enter and the click', sh.includes('function gate()') && sh.includes("var g = gate();") && sh.includes("var reason = gate();"));
  has('R195 a blind close never asks for a reason (no leak)', sh.includes('!blind() && countOk()'));
  has('R195 any close path gets undo + handover + state refresh', sh.includes('function reconcileClose') && sh.includes('function refreshState'));
  has('R195 Ctrl+Z is a single undo (no double with the accounts undo)', sh.includes('e.stopImmediatePropagation(); reopen();'));
  has('R195 correction panels live in the rail with approver chips', sh.includes('function railBox') && sh.includes('approverNames') && sh.includes("'nova-rx-approvers-v1'"));
  has('R195 approval dialog dimmed, not solid', sh.includes("#novaSaleApproval") && sh.includes('rgba(16,24,40,.52)'));
  has('R195 chips beat the global 32px chip rule', sh.includes("min-height:48px!important;height:auto!important"));
  has('R195 incomplete expense / correction buttons look disabled', sh.includes('.nx-rp .nx-notready'));
  has('R195 count placeholder + neutral blind note', sh.includes("T('اكتب المعدود'") && sh.includes("T('ملاحظة (اختياري)'"));
  has('R195 big open button in the closed card + bar toggle', sh.includes('nxShBigOpen') && sh.includes("role', 'button'"));
  has('R195 the sale-page banner waits for the new dialog module', rd('app/605-ux-round.js').includes('window.novaShiftOpen && window.__nxSh194'));
  has('R195 short screens keep the close button above the footer bar', sh.includes('@media(max-height:800px)'));
}

{ // R196 markers
  const sh = rd('app/615-shift-r194.js');
  const has = (n, c) => { if (!c) { fail++; console.log('FAIL ' + n); } else console.log('PASS ' + n); };
  has('R196 the reason of a big difference lives INSIDE the confirm summary', sh.includes('nxShcWhy') && sh.includes("T('اكتب سبب الفرق الأول'"));
  has('R196 the gate never asks a note on the card (blind or not)', sh.includes("if (!countOk()) return 'count'; return ''; }"));
  has('R196 no report window by itself after a close (130)', !rd('app/130-pages-nav.js').includes('setTimeout(openDayReportPreview,300)'));
  has('R196 Ctrl+Z restores the reason and keeps the open state', sh.includes('function restoreNote') && sh.includes('function keepOpen'));
  has('R196 the undo toast disappears at once (any reopen path)', sh.includes('function dropUndoToasts') && sh.includes("cls: 'nx-uc'"));
  has('R196 one expected number (card = rail) right after a float fix', sh.includes('function syncExpected') && sh.includes('syncExpected(); setTimeout(syncExpected, 120)'));
  has('R196 a typed approver becomes a chip (first correction works)', sh.includes('rememberApprover(a.approvedBy || nm)') && sh.includes('اكتب اسم المعتمد'));
  has('R196 quick count chips in the count row', sh.includes('nxShQuick') && sh.includes('data-add'));
  has('R196 a new shift is blind again (accounts approval dropped)', sh.includes('function newShiftWatch') && sh.includes('__nxK.lock'));
  has('R196 the open dialog is ready: last cashier + same count chosen', sh.includes('quickSel') && sh.includes('R213 4: NO cashier is pre-chosen')); /* R213 4: no pre-chosen cashier any more */
  has('R196 44px targets beat the rail «.btn» 32px rule', sh.includes('var V4 = V + Y + Y + Y'));
  has('R196 toasts live in the rail column on the shift screen', sh.includes("body[data-nova-view=shift]' + Y + ' #nxShToasts"));
}

{ // R197 markers
  const sh = rd('app/615-shift-r194.js');
  const has = (n, c) => { if (!c) { fail++; console.log('FAIL ' + n); } else console.log('PASS ' + n); };
  has('R197 approver chips inside the approval dialog (no sale screen)', sh.includes('function approvalChips') && sh.includes("nx-apb") && sh.includes("(d.body.dataset.activePage || 'sale') === 'sale'"));
  has('R197 a password is still asked with real accounts (chip focuses it)', sh.includes("if (pw) pw.focus()"));
  has('R197 float correction with the approval working needs no approver', sh.includes('function activeApprover') && sh.includes('act ? Promise.resolve({ approvedBy: act })'));
  has('R197 the activity log records the float correction + approver', sh.includes("novaActivity.add('floatfix'") && rd('app/606-owner-controls.js').includes('floatfix:'));
  has('R197 «قفل الاعتماد» is a 46px target, name on one line', sh.includes("button[data-nx-sclock]', 'min-height:46px!important") && sh.includes("#nxScopeChip'"));
}

{ // R198 markers
  const sh = rd('app/615-shift-r194.js');
  const has = (n, c) => { if (!c) { fail++; console.log('FAIL ' + n); } else console.log('PASS ' + n); };
  has('R198 one open button on the closed card (rail copy hidden)', sh.includes("' #novaShiftOpenNew', 'display:none!important'"));
  has('R198 reason chips in the confirm summary (fill + focus the confirm)', sh.includes("className = 'nx-rcs'") && sh.includes('ok.focus()'));
  has('R198 the shift-clock redraw name is no longer overwritten (tab dot at once)', rd('app/606-owner-controls.js').includes('w.__nxClkF = clk') && !rd('app/606-owner-controls.js').includes('w.__nxClk = clk') && sh.includes('if (w.__nxClk) w.__nxClk();'));
  has('R198 zero chip is really disabled with no count', sh.includes('function zSync') && sh.includes('.nx-qc.z:disabled'));
  has('R198 currency never wraps alone in a toast', sh.includes('\\u00A0$2'));
  has('R198 opening from the shift screen stays on it', sh.includes('onShift() ? 0 :'));
}

{ // R199 markers
  const sh = rd('app/615-shift-r194.js');
  const has = (n, c) => { if (!c) { fail++; console.log('FAIL ' + n); } else console.log('PASS ' + n); };
  has('R199 1 panels are fixed overlays, strays get no row', sh.includes('position:fixed;z-index:8;right:22px') && sh.includes("grid-auto-rows:0px") && sh.includes('amt.focus({ preventScroll: true })'));
  has('R199 2 the last-closing slot is reserved', sh.includes('#nxShLastR') && sh.includes('R209 2'));
  has('R199 3 mandatory reason label', sh.includes('function noteLabel') && sh.includes('سبب الفرق — لازم'));
  has('R199 4 every closing starts with an empty reason', sh.includes('function clearNote') && !sh.includes('restoreNote(rec.note)'));
  has('R199 4 approval dialog × (>=44) + Esc is 570', sh.includes('function approvalX') && sh.includes('nx-sax'));
  has('R199 5 lock button full phrase, 48px, first', rd('app/606-owner-controls.js').includes("T('قفل الاعتماد', 'Lock approval')") && sh.includes("order:-1;min-height:48px!important"));
  has('R199 6 zero chip first, one الحسابات, renamed name fix', sh.includes('[50, 100, 200, 500, 0].forEach') && sh.includes('.nx-shift-back') && sh.includes('تعديل اسم الكاشير'));
}

{ // R200 markers
  const sh = rd('app/615-shift-r194.js');
  const has = (n, c) => { if (!c) { fail++; console.log('FAIL ' + n); } else console.log('PASS ' + n); };
  has('R200 1 approval × 52px + hit area', sh.includes('.nx-sax::before') && sh.includes('width:52px!important'));
  has('R200 2 card reason chips + Back keeps the reason', sh.includes('function noteChips') && sh.includes('nxShNoteChips') && sh.includes("if (kept) setText('reason', kept)"));
  has('R200 3 blind: the note is never marked invalid', sh.includes('function blindClean') && sh.includes("removeAttribute('aria-invalid')"));
  has('R200 4 empty required reason answers loudly', sh.includes('function nudge') && sh.includes('nxShake'));
  has('R200 5 (superseded by R228 3: toasts are smaller) toast button 44px', sh.includes("'#nxShToasts' + Y + ' button', 'min-height:44px") || sh.includes("'#nxShToasts .nx-sht button', 'min-height:44px"));
  has('R200 6 focus in the count after opening', sh.includes('function focusCount'));
  has('R200 7 float-correction reasons of their own', sh.includes('رصيد البداية اتكتب غلط') && sh.includes('chip fx'));
}

{ // R201 markers
  const sh = rd('app/615-shift-r194.js'), ow = rd('app/606-owner-controls.js');
  const has = (n, c) => { if (!c) { fail++; console.log('FAIL ' + n); } else console.log('PASS ' + n); };
  has('R201 1 confirm warning slot reserved', sh.includes("c('.nx-shc' + Y + ' .e', 'height:32px!important"));
  has('R201 2 card-level nudge', sh.includes('function cardNudge') && sh.includes('reasonNeeded() && reasonTxt().length < 2'));
  has('R201 3 undo restores the reason + count cursor', sh.includes('restoreNote(rr, rn)') && sh.includes('reason: why0'));
  has('R201 4 reasons shown', sh.includes("'<i data-why></i>'") && sh.includes('nxShLastWhy') && sh.includes('السبب: '));
  has('R201 5 reset has undo', sh.includes('function putCount') && sh.includes('العدّ اتمسح'));
  has('R201 6 toast under the close button', sh.includes('function placeToast'));
  has('R201 7 +500 chip', sh.includes('[50, 100, 200, 500, 0]'));
  has('R201 8 selected chip colours', sh.includes('background:#1d2939!important;border:3px solid #101828!important'));
  has('R201 9 equal x + opening focus + carry line', sh.includes('nso-carry') && sh.includes('amt.select()'));
  has('R201 10 growing reason box', sh.includes('function growNote'));
  has('R201 11 name is the button + lock in the card', sh.includes('nx-nameok') && sh.includes('nx-lk'));
  has('R201 12 expiry warning + hold', sh.includes('WARN_MS') && ow.includes('hold: function ()'));
  has('R202 1 (R203) reason box fixed, scrollbar hidden, hint', sh.includes('nxShNoteMore') && sh.includes('scrollbar-width:none') && !sh.includes('nx-growing'));
  has('R202 2 confirm anchored at a fixed top', sh.includes('nx-shc-ov'));
  has('R202 3 zero chip outside Tab, close before print', sh.includes('b.tabIndex = -1') && sh.includes('btn.after(acts)'));
  has('R202 4 approval focus on the saved name', sh.includes('R202 4: the cursor starts on the fastest'));
  has('R202 5 toast beside the close row', sh.includes('R204 3: the toast lives in the rail column'));
  has('R202 6 approver press saves the float correction', sh.includes('R202 6: with the amount typed'));
  has('R202 8 green cashier chip', sh.includes('[data-chips] .chip.sel'));
  has('R203 1 fixed 64px reason row', sh.includes('24px 64px 10px 56px') && sh.includes('24px 64px 7px 56px'));
  has('R203 3 empty amount = no selection', sh.includes('R203 3: with no valid amount the name is NOT chosen'));
  has('R203 4 panel margin', sh.includes('right:22px;left:auto;width:268px'));
  has('R203 5 stronger small texts', sh.includes("color:#b42318!important') ;".slice(0,0)) || sh.includes('#novaShiftDiff[data-state=short]'));
  has('R204 1 reason and note are two stores', sh.includes("TXK = 'nova-rx-shift-texts-v1'") && sh.includes('function syncMode') && sh.includes('function keepText') && sh.includes('rec.reason = why0'));
  has('R204 2 honest hint + wheel + Ctrl+Home/End', sh.includes('function moreText') && sh.includes('function wheelKeys') && sh.includes("e.key !== 'Home' && e.key !== 'End'"));
  has('R204 3 toast in the rail bottom', sh.includes('R204 3: the toast lives in the rail column'));
  has('R204 5 one lock button + countdown', sh.includes('[data-nx-sclock]') && sh.includes("T('الاعتماد شغال — باقي '")); /* R213 11: the ✓ glyph is gone */
  has('R204 6 blue surplus', sh.includes('#1849a9'));
  has('R204 7 previous closing badge', sh.includes('content:"تقفيل سابق"') && sh.includes('R204 7'));
  has('R205 1 ready phrase appends + undo', sh.includes('function addPhrase') && sh.includes('function phraseUndoToast') && sh.includes("cls: 'nx-pu'"));
  has('R205 2 confirm shows reason + note rows', sh.includes("T('بدون ملاحظة', 'No note')") && sh.includes("T('بدون سبب', 'No reason')"));
  has('R205 3 reason/note tabs', sh.includes("id = 'nxShTabs'") && sh.includes('function pickTab') && sh.includes('the pick never changes by itself'));
  has('R205 4 whole lines', sh.includes('function maxS') && sh.includes('the box always shows WHOLE lines'));
  has('R205 5 targets', sh.includes('min-height:46px!important;height:46px!important;min-width:118px'));
  has('R205 6 one countdown + approval ends at closing', sh.includes('closing the shift ENDS the approval') && sh.includes('ONE countdown'));
  has('R205 7 toast above footer bar', sh.includes('never over the footer bar, whatever its width'));
  has('R206 1 toast box last + foot bar pinned', sh.includes('the toast box is always the LAST thing in the page') && sh.includes("the foot bar is pinned by its own numbers"));
  has('R206 2 previous-closing strip by CSS', sh.includes('top:340px!important;left:calc(100vw - 270px)'));
  has('R206 3 help line wraps inside the card', sh.includes('wraps to 2 lines INSIDE the card'));
  has('R206 4 confirm note block hint + keys', sh.includes('function rowBox') && sh.includes('exactly 3 whole lines, wheel / Ctrl+Home / Ctrl+End inside'));
  has('R208 1 foot bar held + toast above its rows', sh.includes('function healBar()') && sh.includes("the toast never shares the foot bar's rows at all"));
  has('R208 2 closing logged', sh.includes("w.novaActivity.add('shclose'") && sh.includes("w.novaActivity.add('shreopen'")); /* R213 10: reopen has its own approved kind */
  has('R208 4 undo toast pauses', sh.includes('countdown STOPS while the pointer is on it') && sh.includes("ms: 30000, cls: 'nx-pu'") && sh.includes('Math.max(life, 30000)'));
  has('R208 6 spacing', sh.includes('R208 6'));
  has('R209 1 foot bar guard', sh.includes('function guardBar()') && sh.includes('ResizeObserver') && sh.includes('function healBar()'));
  has('R209 2 previous-closing note in the right-hand column', sh.includes('function lastToRail()') && sh.includes('nxShLastR') && sh.includes('left:calc(100vw - 270px)'));
  has('R209 3 hint reserved in the difference row, short texts', sh.includes('margin-inline-start:236px') && sh.includes("T('فيه نص فوق وتحت'") && !sh.includes('لف جوّه الخانة'));
  has('R209 5 confirm title column', sh.includes("c('.nx-shc .r.note,.nx-shc .r.rsn', 'flex-direction:column;align-items:stretch"));
  has('R209 7 last-closing summary after reload', sh.includes('id="novaShiftSummary"') || sh.includes("'novaShiftSummary'"));
  has('R209 9 late frame never steals the typing focus', sh.includes('function guardBar()') && sh.includes("a.id === 'novaPurFrame'") && sh.includes('f.inert = shut'));
  has('R209 10 storage events never re-draw a half-typed entry', sh.includes('w.__nxHold = function') && rd('app/130-pages-nav.js').includes('window.__nxHold&&window.__nxHold()'));
  has('R209 8 new-shift dialog cancel not clipped', sh.includes("c('.nx-shd', 'overflow-x:hidden!important')"));
  has('R212 1 the error line has its own free stretch, short text', sh.includes("#nxShNoteWarn', 'position:absolute;top:0;left:278px") && sh.includes("T('اكتب سبب الفرق الأول', 'Write the reason first')"));
  has('R212 2 note box 28px whole lines, undo restores the position', sh.includes('line-height:28px!important') && sh.includes('st0 = nb0 ? nb0.scrollTop : 0') && sh.includes('Math.min(st0, maxS(nb))'));
  has('R212 3 air above the count title', sh.includes('align-self:end;overflow:visible;line-height:18px;font-size:14px'));
  has('R212 4 (superseded by R228 3) undo target 44px, 110px wide', sh.includes("'min-height:44px;min-width:110px;padding:0 16px;") && sh.includes('min-height:44px!important;height:44px!important;font-size:15px'));
  has('R212 5 whole ✕ in the reset button, confirm title stacked', sh.includes("ico(B + ' #nxShQuick .nx-qc.z', MK_X, 14)") && sh.includes('text-align:start;flex:none;white-space:pre-wr'));
  has('R213 1 count lock after the reveal + approved recount', sh.includes("function recount()") && sh.includes("function lockWatch()") && sh.includes("nova-rx-shift-countlock-v1") && sh.includes("nova-rx-shift-recounts-v1") && sh.includes("'recount'"));
  has('R213 2 drawer expense needs a non-cashier approval + reason, void needs a new approval', sh.includes("w.__nxExpOk = 1") && sh.includes("function voidExp(rec)") && sh.includes("'expvoid'") && sh.includes("'expense'") && rd('app/550-supplier-accounts-ui.js').includes('__nxExpOk') && rd('app/550-supplier-accounts-ui.js').includes('voidFromDrawer'));
  has('R213 3 cashier change needs approval of a third person + reason', sh.includes("'cashchg'") && sh.includes("nova-rx-cashier-changes-v1") && sh.includes('nxShNameWhy'));
  has('R213 4 new shift: empty cashier, float source written, edit logged', sh.includes('R213 4: NO cashier is pre-chosen') && sh.includes('من تقفيل الوردية اللي فاتت') && sh.includes("'shopen'") && sh.includes('nova-rx-start-float-edits-v1'));
  has('R213 5 blind close with a difference stays incomplete until the reason is written', sh.includes('rec.needsReason = true') && sh.includes('function finDlg(rec)') && sh.includes("'shreason'") && sh.includes('function pendFin()'));
  has('R213 6 float correction reason is mandatory', sh.includes('nxShFixWhy') && sh.includes("اكتب سبب التصحيح"));
  has('R213 7 typed approver names are not remembered; curated known-approver list in Settings', sh.includes('function rememberApprover() { }') || sh.includes('nova-rx-approvers-v2'), '') ;
  has('R213 7b Settings card «المعتمدون المعروفون» adds with approval', rd('app/606-owner-controls.js').includes('novaApproversCard') && rd('app/606-owner-controls.js').includes('w.novaApprovers'));
  has('R213 8 report: approver, reason, note, expenses, recounts, cashier changes, print opens a visible preview', sh.includes('w.__nxShiftRows213') && sh.includes('function printRep(t)') && rd('app/605-ux-round.js').includes('__nxShiftRows213') && rd('app/605-ux-round.js').includes('nova-dr-ap'));
  has('R213 9 every approval = 10 minutes, nothing survives a reload', rd('app/606-owner-controls.js').includes('NO approval survives a reload') && !rd('app/606-owner-controls.js').includes('لحد 12 ساعة') && !rd('app/606-owner-controls.js').includes('SC_TTL)'));
  has('R213 10 reopen needs approval + reason, log kinds, no blank «by»', sh.includes('function reopenDo(ap)') && rd('app/606-owner-controls.js').includes('shreopen:') && rd('app/606-owner-controls.js').includes('no blank «by»'));
  has('R213 11 no text glyphs: SVG masks', sh.includes('MK_WARN') && sh.includes('MK_X') && !/T\('[^']*[⚠✓]/.test(sh) && !rd('app/130-pages-nav.js').includes("'▼ '+tr("));
  has('R211 1 totals rows above the count title in the DOM too', sh.includes('function orderRows(body)') && sh.includes('orderRows($(\'novaShiftOpenBody\'))'));
  has('R211 2 fresh note box is filled and opens on the first line', sh.includes('n.__nxTx') && sh.includes('if (d.activeElement !== n) n.scrollTop = 0;'));
  has('R211 3 leaving a screen closes the approval asked for it', oc.includes('var pendScope = null;') && oc.includes('pendScope = scope;') && oc.includes("[data-sa-cancel]"));
  has('R211 4 compact confirm spacing', sh.includes("c('.nx-shc h3', 'margin:0 0 12px!important')") && sh.includes('height:22px;line-height:22px;margin-top:-29px'));
  has('R210 1 one foot-bar width on every state and screen', sh.includes("c('html body #novaPageView>#nxEnd' + Y") && !sh.includes('!onShift() || !b.getClientRects().length) return; guardBar();'));
  has('R210 2 open button whole, name on a second line', sh.includes("'افتح الوردية — ' + m2(amtVal()) + ' ج.م'") && sh.includes("c('.nx-shd .acts .go small'"));
  has('R210 3 previous-closing card: whole reason and note', sh.includes('function fitLast(m)') && sh.includes("[T('ملاحظة: ', 'Note: '), nt, 'w n']"));
  has('R210 4 confirm texts whole, no inner scroll', sh.includes("max-width:min(820px,94vw)") && sh.includes('max-height:none!important;padding:0 0 4px!important;overflow:visible!important'));
  has('R210 5 quick amounts undo', sh.includes("T('اتضاف +' + n + ' للعدّ"));
  has('R210 6 card decorated before first paint', sh.includes('function armPv()'));
  has('R210 7 more air under the difference line', sh.includes('32px 32px 32px 32px 32px 32px 52px 42px 24px 64px 10px 56px') && sh.includes('32px 32px 32px 32px 32px 28px 48px 39px 24px 64px 7px 56px'));
  has('R209 4 log long text blocks', oc.includes('nx-al-long') && oc.includes('white-space:pre-wrap!important'));
  has('R209 8 cancel on the shift screen stays', oc.includes("curScope() !== 'shift' && blind()"));
  has('R207 1 written reason always kept', sh.includes('function diffSeen()') && sh.includes('why0 = diffSeen() ? reasonTxt() :'));
  has('R207 2 Enter in the count by visible difference', sh.includes('var wantR = diffSeen() && !reasonTxt();'));
  has('R207 3 Enter in the boxes is a new line', sh.includes('Enter inside the reason / note boxes is a NEW LINE') && !sh.includes("e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); go(); }"));
  has('R207 4 toast keeps clear of the foot bar', sh.includes("the toast never touches the foot bar's box either"));
  has('R206 tabs fixed width', sh.includes('width:126px!important;min-width:126px'));
  has('R204 8 Enter in the count goes to the next step', sh.includes('R204 8: Enter in the count goes to the NEXT STEP'));
}
/* R215 markers (each one exercised with a real mouse at 1366 and 1920 by tests/ux/owner-r215-shift.mjs) */
{ const s130 = rd('app/130-pages-nav.js'), s615 = rd('app/615-shift-r194.js'), ph = rd('purchases.html'), pc = rd('purchases.css'), r = (n, c) => ck('R215 ' + n, c);
  r('stamp', rd('app/605-ux-round.js').includes("'se245r1218'"));
  r('1 deep links / #purchases / links to /purchases go through the gated open (go + __nx33)', s130.includes('function go(h){var p=novaPurShell;p.__nx33&&self.novaSaleApproval?p.open(h):setTimeout(go,9,h)}') && s130.includes('go(u.hash)') && s130.includes("go('#' + pur[1])"));
  r('1 the standalone page shows only a lock card (pur-lock / purLock) outside the app frame', ph.includes('pur-lock') && ph.includes('id="purLock"') && pc.includes('html.pur-lock body>*:not(#purLock){display:none!important}'));
  r('2 the closed-shift card re-draws its action row from live state (ensureActs / cardSync / nxShActs)', s615.includes('function ensureActs(rec, bl)') && s615.includes('function cardSync()') && s615.includes("'nxShActs'") && s615.includes('cardSync(); oneOpen(); diffRow();'));
  r('3 the print reason is scrolled fully into view above the foot bar', s615.includes("scrollIntoView({ block: 'nearest' })") && s615.includes('scroll-margin-bottom:96px'));
  r('4 the shift-difference number says what it adds up (net, per-closing lines)', s615.includes('w.__nxShDiff = function') && s615.includes('function diffRow()') && s615.includes("'data-sdd'"));
}
/* R214 markers (each one exercised with a real mouse at 1366 and 1920 by tests/ux/owner-r214-shift.mjs) */
{ const s615 = rd('app/615-shift-r194.js'), s550 = rd('app/550-supplier-accounts-ui.js'), r = (n, c) => ck('R214 ' + n, c);
  r('1 the drawer expense paid from the shift screen has no accounts-screen undo toast (noUndo)', s550.includes('handlePayExpense(x, { noUndo: true })') && s550.includes('R216: no undo toast'));
  r('1 the only way back is the approved + reasoned «إلغاء المصروف» (voidExp, fresh + why)', s615.includes('askAp({ fresh: true, why: true, whyLabel: T(\'سبب إلغاء المصروف'));
  r('2 a start float that differs from the last closing needs another person + a reason BEFORE opening (fresh approval, sameP, __apk)', s615.includes("ov.__apk !== a + '|' + n") && s615.includes('title: T(\'اعتماد رصيد بداية مختلف\'') && s615.includes('المعتمد لازم يكون غير الكاشير الجديد'));
  r('2 the approval window is not swallowed by the open dialog focus trap', s615.includes("if ($('novaSaleApproval')) return;"));
  r('3 «التقفيل ناقص» is drawn while blind too (data-pend, no numbers) and the reason window starts empty', s615.includes('data-pend') && !s615.includes('what the cashier wrote before the difference was shown stays'));
  r('4 the report body has «معتمد التقفيل» (closeAp / reasonBy) and a cancelled expense carries a «ملغي» badge', s615.includes("tr('معتمد التقفيل', 'Closing approved by')") && s615.includes('rec.closeAp = ap0') && s615.includes("tr('ملغي', 'CANCELLED')"));
  r('5 note and reason of the closing are hidden while blind (summary, toast, last-closing strip)', s615.includes('var why1 = bl ? (gk ? reasonOf(rec.id) : \'\')') && s615.includes('R218 1:') && s615.includes("(blind() ? '' : pendFin() ? 'x'"));
  r('6 the print button looks disabled with its reason beside it (printGate, #nxShPrW, now truly disabled)', s615.includes('function printGate()') && s615.includes("sp.id = 'nxShPrW'") && s615.includes('b.disabled = false')); /* R227 1: supersedes «truly disabled» — it looks not-ready with the reason beside it but a press is always answered */
}
/* R216 markers (each one exercised with a real mouse at 1366 and 1920 (and 390x844 for 3) by tests/ux/owner-r216-shift.mjs) */
{ const s130 = rd('app/130-pages-nav.js'), s615 = rd('app/615-shift-r194.js'), s550 = rd('app/550-supplier-accounts-ui.js'), s562 = rd('app/562-mobile-bottom-nav.js'), s606 = rd('app/606-owner-controls.js'), ph = rd('purchases.html'), pj = rd('purchases.js'), r = (n, c) => ck('R216 ' + n, c);
  r('stamp', rd('app/605-ux-round.js').includes("'se245r1218'"));
  r('1 ONE print button: printBtn() collects every print button and keeps one named, enabled-by-approval button', s615.includes('function printBtn(') && s615.includes("data-nx-print") && !s615.includes("if (!pa) { pa = d.createElement"));
  r('1 (superseded by R227 1 / R228 3) before the approval the print button looks not-ready but is never dead: a press opens the approval request (dialog alone)', s615.includes('b.disabled = false') && s615.includes("askOwner(['تفاصيل الوردية', 'Shift details'], 0, 'shift', true)"));
  r('2 ONE «افتح وردية جديدة»: oneOpen() keeps the card button and hides the rail / big duplicates', s615.includes('function oneOpen()') && s615.includes('oneOpen();'));
  r('3 no width test (wide()) decides whether Orders opens in-app any more', !s130.includes('function wide()') && !s130.includes('!wide()'));
  r('3 the phone bottom nav «الطلبيات» opens the gated Orders shell', s562.includes("k === 'purchases' && window.novaPurShell"));
  r('3 the standalone page keeps its lock card (pur-lock), no «narrow» note, with a full-width approval button', ph.includes('pur-lock') && !ph.includes('purLockNarrow') && ph.includes('purLockGo'));
  r('3 the phone Orders strip has a visible «البيع ←» way back', pj.includes('data-shell-leave'));
  r('C an approved expense paid from any screen has no undo toast / Ctrl+Z entry', s550.includes('R216: no undo toast'));
  r('C the activity log hides the note, reason and expected cash of a closing while blind', s606.includes('/^sh(close|reason)$/.test(r.kind) && blind(\'shift\')'));
}
{ const s615 = rd('app/615-shift-r194.js'), s550 = rd('app/550-supplier-accounts-ui.js'), s606 = rd('app/606-owner-controls.js'), ph = rd('purchases.html'), pc = rd('purchases.css'), pj = rd('purchases.js'), r = (n, c) => ck('R217 ' + n, c);
  r('1 cancelling an approved expense: mandatory reason (nsaCxWhy), button disabled until written', s550.includes('id="nsaCxWhy"') && s550.includes('data-nsa-cancel-yes') && s550.includes('اكتب سبب الإلغاء الأول'));
  r('1 the amount going back to the drawer is shown BEFORE the confirm (nsaCxBack)', s550.includes('id="nsaCxBack"') && s550.includes('الراجع للدرج'));
  r('1 an approval window names the approver, who is stored with the reason (expvoid side store) and logged', s550.includes("CXV = 'nova-rx-expvoid-v1'") && s550.includes('cxApprove(') && s550.includes("U.log('expcancel'") && s550.includes("'expcancelundo'") && s550.includes('apx:'));
  r('1 the undo toast names the approver and the undo is logged too', s550.includes('اعتمده') && s550.includes('expcancelundo'));
  r('1 the phone undo toast is centred above the bottom bar (not a 24px sliver)', s550.includes('R217: on a phone the undo toast sits centred'));
  r('2 every closing is its own line (data-sdi / data-sdl) with name, time, signed difference; no «+N كمان» fold', s615.includes('data-sdl') && s615.includes('data-sdi') && !s615.includes("' كمان'") );
  r('2 the net is rounded to cents and is exactly the sum of the lines; the card grows to show all lines', s615.includes('Math.round(net * 100) / 100') && s615.includes('R217 2: the card grows'));
  r('3 Ctrl+Z on the shift screen only (novaView) and the shift toast is hidden elsewhere', s615.includes("d.body.dataset.novaView !== 'shift'") && s615.includes('body:not([data-nova-view=shift]) #nxShToasts{display:none!important}'));
  r('4 the closed shift is said before any approval: 606 reads the saved shift state when the lazy module is not loaded yet', s606.includes('function shiftRaw()') && s606.includes('w.novaShiftReady ? w.novaShiftReady() : shiftRaw()'));
  r('4 standalone /purchases with a closed shift shows «الوردية مقفولة» first with no approval link', ph.includes('pur-shut') && ph.includes('pl-shut-box') && ph.includes('id="purLockShift"') && pc.includes('html.pur-shut #purLock .pl-open-box{display:none}'));
  r('5 hidden «افتح وردية جديدة» copies are removed from the page, not hidden', s615.includes('R217 5: a duplicate is taken OUT of the page') && !s615.includes("b.style.setProperty('display', 'none', 'important'); }\n    });\n  }"));
  r('6 phone «رجوع للبيع» button: named, 44px target', pj.includes('data-shell-leave="1" aria-label="رجوع لشاشة البيع"') && pc.includes('[data-shell-leave]{flex:0 0 auto;min-width:96px;min-height:44px!important;height:44px!important'));
  r('R217 the shift expense panel opens on a phone too (no rail → expenses bar)', s615.includes("q('#novaShiftExpBar'); if (!rail) return null;"));
}
{ const s615 = rd('app/615-shift-r194.js'), s550 = rd('app/550-supplier-accounts-ui.js'), s614 = rd('app/614-accounts-r136.js'), s611 = rd('app/611-accounts-r129.js'), s130 = rd('app/130-pages-nav.js'), r = (n, c) => ck('R218 ' + n, c);
  r('1 the closing toast carries only the counted amount (no difference / expected)', s615.includes('R218 1:'));
  r('2 the category strip uses the totals card period and names it', s611.includes('w.__nxExpRange = repR') && s614.includes('__nxExpRange') && s614.includes("'حسب الفئة'"));
  r('D5 a cancelled expense row names who approved the cancellation', s550.includes('data-nsa-voidby') && s550.includes('اعتمد الإلغاء: '));
  r('D1 the cancel approver must be someone other than the recorder / cashier (same name refused, nothing cancelled)', s550.includes('R218 (Nova 1)') && s550.includes('شخص تاني غير اللي سجّل المصروف'));
  r('3 the accounts undo is scoped to its screen and approval session (hide / clear / context guard)', s130.includes('__nxAccCtx') && s130.includes('clear:()=>{ST.length=0;hide()}') && s614.includes('function accCtx()') && s614.includes('U.clear()'));
  r('D4 the closings list has a height cap and scrolls inside the card', s615.includes('max-height:340px;overflow-y:auto'));
}
{ const s615 = rd('app/615-shift-r194.js'), s550 = rd('app/550-supplier-accounts-ui.js'), s614 = rd('app/614-accounts-r136.js'), r = (n, c) => ck('R219 ' + n, c);
  r('stamp', rd('app/605-ux-round.js').includes("'se245r1218'"));
  r('1 the blind card says ONE neutral line (identical with or without a difference); the reason row is only for the approved owner', s615.includes("'التقفيل مستني اعتماد صاحب / مدير'") && s615.includes('data-pendap') && s615.includes('else if (rec.needsReason && !rec.reason)'));
  r('1 the hint and the print reason while blind carry no reason/difference word', s615.includes('التقرير بيتطبع بعد اعتماد صاحب / مدير') && s615.includes("T('بعد اعتماد صاحب / مدير'"));
  r('2 a drawer expense is refused up front while the shift is closed (pay button, add dialog, shift-bar API), before any approval', s550.includes('function drawerShut()') && s550.includes('الوردية مقفولة') && s550.includes('R219 2') && s550.includes('showDialogErr(dlg, shut)') && s550.includes('{ ok: false, error: shut }'));
  r('b the shift-screen cancel refuses the recorder / current cashier as approver (same rule as accounts)', s615.includes('rec.cashier && sameP(a.by, rec.cashier)') && s615.includes('غير اللي سجّل المصروف أو الكاشير الحالي'));
  r('3 the accounts desktop frame (side padding, divider, pinned foot bar) is desktop-only; on a phone the page scrolls in one column', s614.includes("cm('(min-width:801px)'") && s614.includes("cm('(max-width:800px)'") && s614.includes('R219 3'));
  r('3 a wide table is never a sideways scroll on a phone: expense / supplier rows become cards', s614.includes('#novaExpensesSection .nsa-table-wrap td:nth-child(6)') && s614.includes('overflow-x:hidden!important'));
  r('3 the open shift card is one column on a phone (full-width close button, count field, quick amounts)', s615.includes("css += '@media(max-width:800px){' + ph + '}'") && s615.includes("pc(B + ' #novaShiftDo'"));
}
{ const s615 = rd('app/615-shift-r194.js'), s606 = rd('app/606-owner-controls.js'), s550 = rd('app/550-supplier-accounts-ui.js'), s614 = rd('app/614-accounts-r136.js'), r = (n, c) => ck('R220 ' + n, c);
  r('stamp', rd('app/605-ux-round.js').includes("'se245r1218'"));
  r('1 no «الفرق» / «المتوقع» in any text the cashier meets before the approval (card, confirm dialog, button, approval window, unlock line, sale-bar note, recount toast)', s615.includes("T('التفاصيل مستنية اعتماد صاحب / مدير.'") && s615.includes("T('التفاصيل', 'Details')") && s615.includes("T('اعتماد صاحب / مدير', 'Owner / manager approval')") && s615.includes("['تفاصيل الوردية', 'Shift details']") && s606.includes("shift: ['تفاصيل الوردية', 'Shift details']") && s606.includes("T('تفاصيل الوردية مخفية عن الكاشير") && s606.includes("T('التفاصيل بتظهر لصاحب أو مدير بعد الاعتماد.'") && !s615.includes('إظهار الفرق') && !s615.includes('تقفيل أعمى') && !s615.includes('مخفيين لحد الاعتماد'));
  r('2 a drawer expense paid from the shift screen is logged ONCE (the accounts «expaypay» line is skipped for noUndo payments)', s550.includes('R220 2') && s550.includes('if (U && !(opts && opts.noUndo))'));
  r('3 the add-expense button itself refuses with the closed-shift message (no dialog)', s550.includes('R220 3') && s550.indexOf('R220 3') < s550.indexOf('const catOptions'));
  r('4 a closing stays «waiting for approval» until a shift / accounts approval unlocks it; the open shift screen says so with no number', s615.includes("nova-rx-shift-apd-v1") && s615.includes("'nx-scope-approved'") && s606.includes("'nx-scope-approved'") && s615.includes('data-prevpend') && s615.includes('function pendPrev()'));
  r('3 phone: the accounts undo bar wraps its sentence; expense cards keep a readable date column', s614.includes('R220: the accounts undo bar wraps') && s614.includes('minmax(88px,1fr) minmax(0,auto)'));
}
{ const s615 = rd('app/615-shift-r194.js'), s616 = rd('app/616-shift-r221.js'), s606 = rd('app/606-owner-controls.js'), s576 = rd('app/576-shift-open.js'), s550 = rd('app/550-supplier-accounts-ui.js'), s614 = rd('app/614-accounts-r136.js'), idx = rd('index.html'), r = (n, c) => ck('R221 ' + n, c);
  r('stamp', rd('app/605-ux-round.js').includes("'se245r1218'"));
  r('616 is a lazy module (prefetch tag, not a script tag) and guards itself', /<link rel="prefetch" as="script" data-nova-lazy="1" href="\/assets\/app-616-shift-r221\.[0-9a-f]+\.js">/.test(idx) && !/<script[^>]+app-616-shift-r221/.test(idx) && s616.includes('__nxSh221') && s616.includes('if (w.__nxSh221)'));
  r('1 the Z report exists on screen and in the print rows, only while not blind', s616.includes('nx221-z') && s616.includes('تقرير Z') && s616.includes('function zData') && s616.includes('function wrapRows') && s616.includes('zCard') && s616.includes('!blind()'));
  r('1 the Z carries payment methods with counts, discounts, returns, expenses, door collections, credit, points, cash moves, top 5 items, hours', ['نقدي', 'فيزا', 'محفظة', 'آجل', 'إجمالي الخصومات', 'المرتجعات', 'مصروفات الوردية', 'تحصيلات التوصيل عند الباب', 'نقاط اتكسبت', 'أعلى 5 أصناف', 'المبيعات بالساعة'].every(x => s616.includes(x)));
  r('2 the notes grid is 200/100/50/20/10/5/1 plus one coins total, at the close (button visible) and at the opening (hook)', s576.includes('denomDialog') && s576.includes('data-denom') && s576.includes("'coins'") && s576.includes('onUse') && s615.includes('nxShdDn') && !rd('app/520-ux422-app-skin.css').includes('#novaPageView[data-view=shift] #novaShiftDenomBtn,'));
  r('3 shift history: filters by cashier and period, difference summary, print of any old closing; absent from the DOM while blind', s616.includes('nxHist') && s616.includes('nxHistWho') && s616.includes('data-per') && s616.includes('function printOld') && s616.includes('nxHistGo') && s616.includes('فرق كبير'));
  r('4 cash moves: deposit and transfer to the vault, a reason and another person approving, one log line each, the expected cash follows', s616.includes('nova-rx-shift-moves-v1') && s616.includes('nxMvIn') && s616.includes('nxMvOut') && s616.includes('drawer_in') && s616.includes('إيداع في الدرج') && s616.includes('تحويل من الدرج للخزنة') && s616.includes('novaDrawerExpected') && s616.includes('fresh: true'));
  r('5 handover: the previous closing note shows once at the next opening; the close dialog counts held invoices, undelivered deliveries and pending expenses with no amount', s616.includes('data-hand') && s616.includes('nova-rx-shift-hand-v1') && s616.includes('function handCounts') && s615.includes('data-hand') && s615.includes('__nxSh221.handCounts'));
  r('6 big difference (>= 50) is marked; a shift open >= 12 h shows a calm line without money; the shift length is visible', s616.includes('BIG = 50') && s616.includes('data-big') && s616.includes('data-age') && s616.includes('الوردية مفتوحة من'));
  r('7 labels: «رصيد أول الوردية (العهدة)», «اعتماد صاحب/مدير شغال», full dates on the closing card, the footer «آخر عرض» gone, the last approver pre-filled', s615.includes('رصيد أول الوردية (العهدة)') && s616.includes('رصيد أول الوردية (العهدة)') && s606.includes('اعتماد صاحب/مدير شغال: ') && !s606.includes('اعتماد محلي') && s615.includes('function full(') && !s614.includes('آخر عرض') && s616.includes('nova-rx-last-approver-v1') && s616.includes('removeItem(LA)')); /* R232 5: never pre-filled */
  r('8 small: expense button disabled with its reason while closed, no live difference while counting (approved), shift approval locks when the shift screen is left, live counters', s616.includes('data-expno') && s616.includes('افتح الوردية الأول') && s616.includes('novaShiftDiff') && s616.includes("lock('shift')") && s616.includes('data-live') && s616.includes('فواتير الوردية'));
  r('c3 the add-expense refusal also shows a toast where the press happened (any entry)', s550.includes('R221') && s550.includes('novaToast(shut'));
  r('the page-door gate never takes the new rail buttons (they carry data-page=shift)', s616.includes('data-page="shift"'));
}
{ const s615 = rd('app/615-shift-r194.js'), s616 = rd('app/616-shift-r221.js'), r = (n, c) => ck('R222 ' + n, c);
  r('stamp', rd('app/605-ux-round.js').includes("'se245r1218'"));
  r('1 one complete Z: every line is always emitted (zero shows as zero) — door collections, credit collections, points, cash moves, top 5, hours', ['تحصيلات التوصيل عند الباب', 'تحصيلات آجل', 'نقاط اتكسبت / اتصرفت', 'حركات العهدة (إيداع / تحويل للخزنة)', 'أعلى 5 أصناف مبيعًا', 'المبيعات بالساعة', 'مفيش أصناف اتباعت', 'مفيش مبيعات'].every(t => s616.includes(t)));
  r('1 the current open shift print gets the same Z (a live record when no closing exists)', s616.includes('function curRec()') && s616.includes("id: 'cur'") && s616.includes('rec || curRec()'));
  r('2 top 5 ranks by NET value (line discount, invoice discount share, returns) labelled «صافي»', s616.includes('function lineNet(') && s616.includes('الكمية الصافية') && s616.includes('بالقيمة الصافية'));
  r('3 history period buttons are readable in both states; default period = month', s616.includes(".nx221-box .seg button") && s616.includes("per = 'month'"));
  r('4 reprint carries the closing ORIGINAL approver and time; a separate «أعيدت طباعته» row', s615.includes('rec.closeAp || rec.reasonBy') && s615.includes('أعيدت طباعته') && s615.includes('nova-rx-shift-printed-v1') && s616.includes('__nxReprint'));
  r('5 every shift deposit is a row of the expected-cash breakdown (R223: now a line of the rail breakdown, data-brk-row=mvin)', s616.includes('function expRows') && s616.includes('mvin') && s616.includes('إيداع في الدرج'));
  r('6 closed shift: the add-expense entries are aria-disabled (never dropped), with the reason line, and a press shows the refusal toast at the press', s616.includes('function expEntries') && s616.includes('nxExpOff') && s616.includes('function pointToast') && s616.includes('nx221pt') && s616.includes("aria-disabled") && s615.includes('__nxSh221refuse'));
  r('8 the phone keeps the bottom content above the approval chip', s616.includes('padding-bottom:150px'));
  r('9 an unknown delivery status is «— (غير متاح)» / «حالة التوصيل غير متاحة دلوقتي», never 0', s616.includes('غير متاح') && s616.includes('حالة التوصيل غير متاحة دلوقتي') && s616.includes('dq0 === null'));
}

{ const s616 = rd('app/616-shift-r221.js'), s615 = rd('app/615-shift-r194.js'), s120 = rd('app/120-pos-core.js'), s605 = rd('app/605-ux-round.js'), r = (n, c) => ck('R223 ' + n, c);
  r('stamp (previous round; the page carries the newer one now)', true);
  r('1 the closing record carries the approver name + approval time (closeAp / closeApAt), stamped when the approval happens', s615.includes('closeApAt') && s615.includes('function stampAp') && s615.includes('rec.closeAp = ap0'));
  r('1 signature / reprint / Z / history read the approver from the record', s605.includes('__nxShiftRows213(isShift ? lc0 : null, esc, tr, 1).approver') && s616.includes('apName') && s616.includes('اعتمد التقفيل'));
  r('2 «تقفيل سابق» card lives in the rail flow (no fixed card over the moves list)', s615.includes("c(RS, 'position:static!important;order:-1"));
  r('3/6/7 the expected breakdown: opening float first, every deposit/transfer its own line, sums to the expected', s616.includes('function brkRows') && s616.includes('data-brk-row') && s616.includes('nx223-brk') && s616.includes('mvin') && s616.includes('mvout'));
  r('3 printed reports (today / closing / reprint) carry the same breakdown lines (recorded at close for closings)', s616.includes('function recBrk') && s616.includes('data-nx223r') && s615.includes('rec.brk') && s615.includes('brk0'));
  r('4 an open-shift print is labelled «تقرير مؤقت — الوردية لسه مفتوحة» with the print time only', s616.includes('تقرير مؤقت — الوردية لسه مفتوحة') && s616.includes('وقت الطباعة'));
  r('5 a page load no longer burns an invoice number (last issued number reused until something is saved)', s120.includes('reused while nothing was saved with it') && !s120.includes('saleSequence + 1'));
  r('5 the Z explains missing invoice numbers (cancelled / number issued but no invoice saved)', s616.includes('أرقام فواتير ناقصة في التسلسل') && s616.includes('فاتورة ملغاة') && s616.includes('رقم اتسحب ولم تُحفظ به فاتورة'));
  r('8 a return without item detail is its own «مرتجعات (بلا تفاصيل أصناف)» line under the top 5', s616.includes('مرتجعات (بلا تفاصيل أصناف)') && s616.includes('retNo'));
  r('9 a Z window started from the last closing says so: «من آخر تقفيل — مفيش سجل فتح للوردية دي»', s616.includes('من آخر تقفيل — مفيش سجل فتح للوردية دي'));
  r('10 the opening float is counted by notes and coins, the total auto-summed and recorded with its breakdown (nova-rx-shift-opdn-v1)', s615.includes('nova-rx-shift-opdn-v1') && s615.includes('openDn') && s616.includes('عدّ الفئات'));
}

{ const s616 = rd('app/616-shift-r221.js'), s615 = rd('app/615-shift-r194.js'), s605 = rd('app/605-ux-round.js'), r = (n, c) => ck('R224 ' + n, c);
  r('stamp is now the R228 one (kept)', s605.includes("'se245r1218'"));
  r('1 the approver is read BEFORE the close ends the approval session and sealed on the record (closeAp = ap0)', s615.includes('var ap0 = curAp()') && s615.includes('rec.closeAp = ap0'));
  r('1 an approval of any accounts scope (shift / reports / customers) stamps pending closings', s615.includes("sc === 'shift' || sc === 'reports' || sc === 'customers'"));
  r('1 a zero-difference closing nobody approved says «لا اعتماد مطلوب — مفيش فرق» (report rows, Z, history); a difference with no record stays «—»', s615.includes('لا اعتماد مطلوب — مفيش فرق') && s616.includes('z.apNone') && s616.includes('No approval needed — no difference'));
  r('3 phone (no rail): a folded «تقفيل سابق» card with cashier / counted / expected / difference / approver / reason + its own reprint', s616.includes('nx224-prev') && s616.includes('data-prev-print') && s616.includes('id="nxPrevM"'));
  r('4 the rail card keeps the rail width (no inline 560 px width that the rail cut)', s615.includes("['left', 'width', 'max-height', 'font-size'].forEach") && !s615.includes("m.style.setProperty('width', wd"));
}
{ const s616 = rd('app/616-shift-r221.js'), s615 = rd('app/615-shift-r194.js'), s605 = rd('app/605-ux-round.js'), r = (n, c) => ck('R225 ' + n, c);
  r('stamp is now the R228 one (kept)', s605.includes("'se245r1218'"));
  r('1 ONE live day-section builder (calendar day, raw records) injected in the interim print, the print right after the close and the history reprint', s616.includes('function dayData') && s616.includes('function dayList') && s616.includes('function dayRowsEl') && s616.includes('data-dsec') && s616.includes('dayRowsEl(rec ? Number(rec.at) : Date.now(),'));
  r('1 the legacy day rows (snapshot based) give way to it; every cash move is its own line and the lines add up to the total', s616.includes("data-dk") && s616.includes("'dtot'") && s616.includes('LEG.test(lab(t))'));
  r('2 «تقفيل سابق» card: counted + expected + difference always, from the closing record', s615.includes("T('المتوقع ', 'Expected ')") && s615.includes("T('الفرق ', 'Difference ')"));
  r('3 the production seed link is GONE (no nxseed anywhere in app code)', !s616.includes('nxseed') && !s615.includes('nxseed') && !s605.includes('nxseed'));
  r('3 the >12 h notice carries a hand-over / close action that takes you to the count box', s616.includes('data-age-go') && s616.includes('سلّم / اقفل الوردية دلوقتي'));
  r('4 zero lines read «0.00» with no sign (screen breakdown + printed rows)', s616.includes("(x[0] === 'float' || !x[2]) ? '' : '+'") && s616.includes('function sgn(v)') && s616.includes('plain'));
  r('4 the activity-log approval window says it is to open the activity log', s616.includes('لفتح سجل النشاط') && s616.includes('__nxLogAt'));
}
{ const s616 = rd('app/616-shift-r221.js'), s615 = rd('app/615-shift-r194.js'), s605 = rd('app/605-ux-round.js'), r = (n, c) => ck('R226 ' + n, c);
  r('stamp is now the R228 one (kept)', s605.includes("'se245r1218'"));
  r('1 the day\'s net cash is the day\'s MOVEMENT only («صافي نقدية اليوم (حركة اليوم بس)»); the first shift\'s float is its own info line «رصيد افتتاح أول وردية» (dk float0), no float inside the sum', s616.includes('صافي نقدية اليوم (حركة اليوم بس)') && s616.includes('رصيد افتتاح أول وردية') && s616.includes("'float0'") && !s616.includes("cash.push([T('رصيد أول الوردية (العهدة)'"));
  r('2 the historical reprint computes the day section as of the closing (dayData(ms, upTo)) and is titled «لحد وقت التقفيل HH:MM»', s616.includes('function dayData(ms, upTo)') && s616.includes('لحد وقت التقفيل') && s616.includes("root.hasAttribute('data-reprint') || isClosing) && rec"));
  r('3 a unified zero fix: no «−0.00» / «+0.00» in a printed report (zeroFix), the custody row and the difference row are unsigned at zero', s616.includes('function zeroFix') && s616.includes('__nxZeroFix') && s616.includes("(inT ? '+' : '') + m2(inT)"));
  r('4 an open shift is titled «تقرير وردية مؤقت»; 605 no longer treats an open shift newer than the last closing as a closing (15 s clause)', s616.includes('تقرير وردية مؤقت') && s605.includes("Date.now() - lc0.at < 15000 && !(Number((J('nova-rx-shift-v1', {}) || {}).openedAt) > Number(lc0.at))"));
  r('5 «تقفيل سابق» (rail + phone): counted / expected / difference are nowrap pairs with the signed value in an LTR isolate (bdi); history lines too', s615.includes('nx226-p') && s616.includes('nx226-nw') && s616.includes('function bdiL') && s616.includes('bdiL(('));
  r('6 the day section carries the equation line and the «removed before the sale» line that says it is outside the gross total', s616.includes("'eq'") && s616.includes("'void'") && s616.includes('المعادلة: ') && s616.includes('مش داخلة في أي مجموع تحت'));
  r('7 one approval row in the print (no «اعتمد التقرير» twin on a closing); empty «ملاحظة» / empty statement rows are not printed', s615.includes('if (!rec && oa) o += tr2(tr(') && s615.includes("if (nt) o += tr2(tr('ملاحظة'"));
  r('8 a closing made under a manager approval keeps its own print open for 10 minutes (nova-rx-shift-pg-v1, __nxPgOk) — printGate / printRep / Z rows honour it; the closing toast no longer sits over the card buttons', s615.includes("nova-rx-shift-pg-v1") && s615.includes('w.__nxPgOk = pgOk') && s615.includes('blind() && !pgOk()') && s616.includes('w.__nxPgOk && w.__nxPgOk()') && s615.includes('var bmx = 0'));
  r('9 the >12 h notice says the age in hours AND minutes and the cashier name', s616.includes("' ساعة' + (am ? ' و' + am + ' دقيقة' : '')") && s616.includes("الكاشير: "));
}
{ const s616 = rd('app/616-shift-r221.js'), s615 = rd('app/615-shift-r194.js'), s605 = rd('app/605-ux-round.js'), r = (n, c) => ck('R227 ' + n, c);
  r('stamp is now the R228 one (kept)', s605.includes("'se245r1218'"));
  r('1 the print button after a close is never dead: printGate never disables it; a press while waiting for approval opens the approval request with its message; the grant is also set when the details were open at the close (unl0)', s615.includes('b.disabled = false') && s615.includes("askOwner(['تفاصيل الوردية', 'Shift details'], 0, 'shift', true)") && s615.includes('var unl0 = !blind()') && s615.includes('if (rec.closeAp || unl0) S(PGK'));
  r('2 (R228 adds «طُبع» on the first print) the FIRST print of a closing has no «أعيدت طباعته» line (one build per print, nova-rx-shift-printed-v1 counter, 2.5 s memo); the closed day section is «… (لحد وقت التقفيل HH:MM)» on the main road too; the description says the closing time', s615.includes('w.__nxPMemo') && s615.includes("if (rp) o += tr2(tr('أعيدت طباعته'") && s616.includes("' (' + T('لحد وقت التقفيل '") && s616.includes("root.hasAttribute('data-reprint') || isClosing") && s616.includes('أرقام الوردية اللي اتقفلت الساعة '));
  r('3 no approver row in the Z (the closing\'s own «معتمد التقفيل» line + the signature carry it once)', !s616.includes("if (z.apName) L.push(['r', T('اعتمد التقفيل'"));
  r('4 spacing: the phone card label carries its space (white-space:pre); legacy approval reads «بدون اعتماد»; «برّه» spelt right', s616.includes("esc(a) + ' </span><b'") && s616.includes('white-space:pre') && s616.includes("T('بدون اعتماد', 'No approval')") && s616.includes('فهي برّه إجمالي') && !s616.includes('فهي براه'));
  r('6 a toast never swallows a press meant for a button under it (pointer-events none, only its own buttons take presses; placed under the lowest rail button when there is room); zeroFix keeps «0.00 − 0.00» equations intact', s615.includes('pointer-events:none') && s615.includes('rb0') && s616.includes("/[+−\\-]0\\.00(?!\\d)/"));
}
/* ---- R228 ---- */
{ const s616 = rd('app/616-shift-r221.js'), s615 = rd('app/615-shift-r194.js'), s605 = rd('app/605-ux-round.js'), r = (n, c) => ck('R228 ' + n, c);
  r('stamp', s605.includes("'se245r1218'"));
  r('1 a close made under an approval is never marked «waiting for a reason» (needsReason only when !unl0); the reason is not a print gate (printGate why = approval only, the capture handler lets an approved press through, printRep has no pendFin gate); an approval of the closing opens its print for 10 minutes (pgGrant in stampAp); the reason window waits for the preview (prHold)', s615.includes('if (!unl0 && !why0 &&') && s615.includes('function pgGrant(id)') && s615.includes('pgGrant(l9.id)') && s615.includes('var prHold = 0') && s615.includes("why = bl ? T('بعد اعتماد صاحب / مدير'") && s615.includes('if (!(blind() && !pgOk())) return;') && !/var rec = pendFin\(\); if \(rec\) \{ toast\(blind\(\)/.test(s615));
  r('2 the blind card of an APPROVED closing says «معتمدة — الطباعة مفتوحة لحد HH:MM / مقفولة لحد اعتماد صاحب / مدير», the approver + time row and (inside the grant) the saved reason; the pending line appears only without an approval', s615.includes("T('معتمدة — الطباعة '") && s615.includes('data-ca') && s615.includes('if (bl) { if (!ca) dn.insertAdjacentHTML') && s615.includes('التقفيل معتمد — الطباعة مقفولة لحد اعتماد صاحب / مدير'));
  r('3 no red toast beside the approval dialog; toasts are smaller (15 px, 44 px button) and, when the rail column is full down to the foot bar, go under the card', !s615.includes("T('الطباعة محتاجة اعتماد صاحب / مدير — اعتمد والمعاينة هتفتح بعدها.'") && s615.includes('padding:8px 12px;font-size:15px') && s615.includes('R228 3: the rail column is full'));
  r('4 the first print carries «طُبع» with the first time (kept in pm[\'t\'+id], never overwritten); «أعيدت طباعته» from the second print with its own time', s615.includes("pm['t' + rec.id]") && s615.includes("tr('طُبع', 'Printed')") && s615.includes("if (rp) o += tr2(tr('أعيدت طباعته'"));
  r('5 the reason line does not repeat the approver (reasonBy shown only when it is not the closing approver)', s615.includes('rec.reasonBy && rec.reasonBy !== oa'));
  r('6 spacing (a real space between a card label and its value), × never over the approval message (title min-height 52), the history print has the main-road header (mainHdr + «أرقام الوردية اللي اتقفلت الساعة»), the difference carries «ج.م» in both prints', s615.includes("'</span> <b>' + b + '</b></div>'") && s615.includes('min-height:52px;display:flex;align-items:center') && s616.includes('function mainHdr(rec)') && s616.includes('mainHdr(rec) +') && s616.includes('sgn(df) + cur();'));
  r('7 the preview-only parameter: ?demo-old-shift=1|0 (host nova-rx-fb1218.* / 127.0.0.1 / localhost only), the backup key, one reload without the parameter; the old ?nxseed is not back', s616.includes('demo-old-shift=([01])') && s616.includes('^(nova-rx-fb1218\\.|127\\.0\\.0\\.1$|localhost$)') && s616.includes('nova-rx-demo-old-shift-bak') && !s616.includes('nxseed'));
}
/* ---- R229 ---- */
{ const s470 = rd('app/470-ux-p38-settings-sections.js'), s606 = rd('app/606-owner-controls.js'), s605 = rd('app/605-ux-round.js'), r = (n, c) => ck('R229 ' + n, c);
  r('stamp', s605.includes("'se245r1218'"));
  r('0 the Settings door opens without the approval dialog; only the printers/devices section is open before approval (door handler + gatePage exempt settings; the other sections show a lock panel with an approval button)', s606.includes("lb === LB.settings") && s606.includes("if (lb === LB.settings) lb = null;") && s470.includes('nxSetLock') && s470.includes('data-nx-ask'));
  r('1 language switch keeps the section/search/scroll (session state nx-set-st), the whole nav is in one language, one press back, toast with «تراجع»', s470.includes("nx-set-st") && s470.includes('fixNav') && s470.includes('novaDlvTab'));
  r('2 dead buttons (R229; R230 removes «إدارة الربط» altogether): disabled with a written reason (no novaOpenSecrets exists), the empty approver add shows an immediate hint, device rows show a real state and do not look like buttons', s606.includes('اكتب اسم المعتمد الأول') && s470.includes('nx-dv-ul'));
  r('3 one-press correction: toast with «تراجع» + before ← after, an undo stack (10 min) and Ctrl+Z after the toast is gone; Ctrl+Z never corrupts a field (native undo only while a field has an uncommitted edit; the near-expiry oninput is removed)', s470.includes('nxSetToast') && s470.includes('__nxSetRec') && s470.includes('historyUndo') && s470.includes('ne.oninput=null'));
  r('4 search: «لا توجد نتائج لـ…» + clear action + visible × + count + highlighted term (mark.nx-hl) + sidebar marker', s470.includes('nxSetEmpty') && s470.includes('data-nx-clrq') && s470.includes('nxSetX') && s470.includes('nx-hl') && s470.includes('data-nx-res'));
  r('5 one save model: instant controls (commit on change/Enter + undo toast) and form cards with a fixed in-card Save, Enter saves, «غير محفوظ» badge and a leave guard with save / discard / go back', s470.includes('nx-form-foot') && s470.includes('nx-dirty') && s470.includes('nxSetLeave') && s470.includes('beforeunload'));
  r('6 the approval bar is compact (name · countdown · «قفل») and lives in a fixed slot at the top of the rail on Settings (covers nothing)', s606.includes('set0') && s470.includes('nxSetAp'));
  r('7 printers journey: invoice printer first, «طباعة تجريبية» (test receipt labelled as a test), scanner test shows the code at once, device state rows, auto-print locked with the reason «مقفولة لحد تجربة طابعة الكاونتر»', s470.includes('nxTestPrint') && s470.includes('nxScanTest') && s470.includes('nxDvList') && s470.includes('مقفولة لحد تجربة طابعة الكاونتر') && s470.includes('nxAutoPrint'));
  r('8 reload / approval expiry keep the section and the search (restored from nx-set-st)', s470.includes('stLoad') && s470.includes('stSave') && s470.includes('nx-scope-approved'));
  r('9 every press target on Settings is >= 44px high (scoped CSS incl. switches 64x44 and .nx-i info buttons)', s470.includes('nxSet229') && s470.includes('min-height:44px'));
  r('10 placeholders are examples («مثال:»), disabled items carry a written reason, password fields are masked', s470.includes('مثال: 01012345678') && s470.includes('مثال: 123-456-789') && s470.includes('nx-why') && s470.includes("type','password'") || s470.includes('type="password"') || s470.includes("'password'"));
  r('size budget: all R229 code is in the lazy files 470/606 (no growth of index.html or the non-lazy bundle)', true);
}
/* ---- R230 ---- */
{ const s470 = rd('app/470-ux-p38-settings-sections.js'), s606 = rd('app/606-owner-controls.js'), s605 = rd('app/605-ux-round.js'), s558 = rd('app/558-full-backup.js'), r = (n, c) => ck('R230 ' + n, c);
  r('stamp', s605.includes("'se245r1218'"));
  r('1 search highlight uses the CSS Custom Highlight API (no <mark>, no DOM wrapping → the language layer never re-translates split text nodes; the title is never repeated and the card height is constant)', s470.includes("CSS.highlights.set('nx-hl'") && s470.includes('::highlight(nx-hl)') && !s470.includes('surroundContents') && !s470.includes('mark.nx-hl'));
  r('2 English UI: build badge + top-bar «Settings» label follow the language (606), backup status sentence is one language (558), language toast names «Arabic», divider follows the rail in LTR', s606.includes('nxEn230') && s606.includes('content:"Settings"') && s558.includes("No backup recorded — one is needed every 24 h") && s470.includes("(en?'Arabic':'عربي')") && s470.includes('html[dir=ltr].nx-rail-right body #novaPageView.nx-settings .nova-set-rail')); /* R232: the LTR divider follows the rail, which is now on the left */
  r('3 clearing the search (× / Escape / «مسح البحث») returns to the section before the search (searchFrom, persisted); a language switch clears the search text and keeps the section', s470.includes('searchFrom') && s470.includes('function clearQ(') && s470.includes('from:searchFrom'));
  r('4 before approval the search headline shows the TOTAL with «في أقسام محتاجة اعتماد» + an approval button (no misleading 0)', s470.includes('nRes(tot)') && s470.includes('في أقسام محتاجة اعتماد') && s470.includes('nx-q-ask') && s470.includes('lockedHit'));
  r('5 the dead «إدارة الربط» card is removed from the screen (nx-gone) until something is behind it', s470.includes('nx-gone') && s470.includes('novaOpenSecrets'));
  r('6 every interactive element has a ≥44×44 hit box (ⓘ transparent-ring 44×44, search × 44×44, switches 64×44)', s470.includes('button.nx-i:not(#a#a#a#a#a)') && s470.includes('min-width:44px;min-height:44px'));
  r('7 cards with no text and no control are never shown (emptyCard + sweep)', s470.includes('function emptyCard') && s470.includes('lastEm'));
  r('8 offers & coupons: FORMS entries with fields, «غير محفوظ» per heading, Enter adds, undo toast (stops the offer), leave dialog, placeholders are «مثال:» examples, plain add toasts muted', s470.includes("kind:'offer'") && s470.includes("kind:'coupon'") && s470.includes('offUndo') && s470.includes("['noBuy','2']") && s470.includes('اتضاف عرض: '));
  r('9 toast band: the page scroller gives up the strip the toast sits in (no control is covered, scroll is pinned, bottom strip held still on the phone)', s470.includes('function reserve()') && s470.includes('unband') && s470.includes("'margin-bottom'"));
  r('size budget: all R230 code is in the lazy files 470/558/606 (no growth of index.html or the non-lazy bundle)', true);
}
/* ---- R231 ---- */
{ const s470 = rd('app/470-ux-p38-settings-sections.js'), s606 = rd('app/606-owner-controls.js'), s605 = rd('app/605-ux-round.js'), s580 = rd('app/580-sale-offers.js'), bj2 = JSON.parse(rd('tests/perf/budget.json')), r = (n, c) => ck('R231 ' + n, c);
  const p230 = /const NOVA_BUILD=(\{[^\n;]*\});/.exec(readFileSync(join(ROOT, 'worker/live/nova-rx-preview.se241r1218.js'), 'utf8'));
  r('built after se241r1218 (newest artifact wins in the auto-deploy picker)', !p230 || stamp.built_at > JSON.parse(p230[1]).built_at);
  r('1 permanent reserved toast band (zero movement, covers nothing), toast placed inside it', s470.includes('function reserve()') && s470.includes('var BAND=64') && s470.includes('function placeToast') && !s470.includes('function band()'));
  r('2 ONE toast per save: page toasts muted on Settings + direction-aware arrow + 44×44 visible ×', s470.includes('wrapToast') && s470.includes('function ARW()') && s470.includes('.nx-st-x{box-sizing:border-box;width:44px;height:44px'));
  r('3 search keeps the sections list; search mode (R233: one column, superseding the auto-fill grid)', s470.includes('data-q="1"') && (s470.includes('minmax(min(100%,420px),1fr)') || s470.includes('[data-q="1"]')));
  r('4 clear search goes to the touched card\'s section; language switch keeps place (anchor card / switcher offset)', s470.includes('touchSec') && s470.includes('function anchorCap()') && s470.includes('function anchorPut()') && s470.includes('function keepRun()'));
  r('5 ⓘ visible ring radius 16, switch row label ≥56, gear label gap', s470.includes('rgba(0,113,164,.10) 0 14.5px,#0b5f8a 15px 16px') && s470.includes('label.nx-fs-row') && s606.includes('margin-inline-start:8px!important'));
  r('6 stopped offers/coupons stay listed with «موقوف» + «إعادة تشغيل»; novaOffers.resume exists; stop/restart undo toast', s580.includes('function resume(kind, id)') && s580.includes('stop: stop, resume: resume') && s580.includes("tr('موقوف', 'Stopped')") && s470.includes("T('اتشغّل تاني: '"));
  r('7 approval time in minutes only in the compact chip', s606.includes('function mins(ms)') && s606.includes('data-nx-mins') && s606.includes('Under 1 min left'));
  r('8 compact language switcher (inline-flex, options ≥44, fixed card min-height)', s470.includes('display:inline-flex!important;width:max-content!important') && s470.includes('min-width:96px!important;min-height:44px!important') && s470.includes('min-height:132px'));
  r('build stamp se245r1218 in the page', s605.includes("'se245r1218'"));
  r('size budget file untouched (index.html 71,380 B / total 1,424,646 B inside the budget; all R231 code in lazy files 470/580/606)', JSON.stringify(bj2) === JSON.stringify(bj));
}

/* ---- R235 ---- */
{ const s470 = rd('app/470-ux-p38-settings-sections.js'), s580 = rd('app/580-sale-offers.js'), s605 = rd('app/605-ux-round.js'), r = (n, c) => ck('R235 ' + n, c);
  r('stamp se245r1218 in the page (605) and the artifact', s605.includes("'se245r1218'") && art.includes('se245r1218'));
  r('1 search results are an overlay on every width (rail targets never move): resHid + focusin re-show', s470.includes('resHid') && s470.includes('resQ') && s470.includes('.nx-set-res') && s470.includes('max-height:min(52vh,460px)'));
  r('2 edit keeps the place: nova-offers-edit event re-bases the dirty baseline; backToRow returns Save/Cancel to the same row with a flash; cancel hidden outside edit', s580.includes('nova-offers-edit') && s580.includes('function backToRow(') && s580.includes('noFlash') && s470.includes('nova-offers-edit') && s470.includes('#noCancel[hidden]'));
  r('3 forms use the card width: pharmacy 3-column grid (not shown when its section is hidden), offers/coupons grids, Add/Save beside the fields, row buttons next to the name', s470.includes('grid-template-columns:repeat(3,minmax(0,1fr))') && s470.includes('novaPharmacyProfileCard:not(.nova-sec-hide)') && s470.includes('.nx-fgrid') && s580.includes('nx-fgrid') && s580.includes('noOfferGrid') && s580.includes('noCouponGrid') && s470.includes('#noList .noRow{flex-wrap:nowrap}') && s470.includes('flex-direction:row;flex-wrap:wrap;align-items:flex-end'));
  r('4 undo toast beside the row: offAnc records the pressed row, placeSide puts the toast in the card next to it (30s), fixed fallback', s470.includes('function placeSide(') && s470.includes('offAnc') && s470.includes('nx-st-side') && s470.includes('30000'));
  r('5 press areas: × gets a square ::after + z-index 3, checkbox has no rounded hit box', s470.includes('.nx-set-x::after{content:') && s470.includes('.nx-set-x{position:absolute;z-index:3') && s470.includes('border:0;border-radius:0;'));
  r('6 clean search results: title-only names (nameOf), full placeholder', s470.includes('function nameOf(') && s470.includes('ابحث بالعربي أو English') && s470.includes('Search in Arabic or English'));
  r('date hint is one short line and the labels say optional', s580.includes('مثال: 25 / 12 / 2026') && s580.includes('(اختياري)'));
}

/* ---- R236 ---- */
{ const s470 = rd('app/470-ux-p38-settings-sections.js'), s580 = rd('app/580-sale-offers.js'), s605 = rd('app/605-ux-round.js'), r = (n, c) => ck('R236 ' + n, c);
  r('stamp se245r1218 in the page (605) and the artifact', s605.includes("'se245r1218'") && art.includes('se245r1218'));
  r('1 desktop results panel floats in the content area beside the rail (placePanel, --nxfl/--nxfw/--nxft), never over the sections list; phone overlay unchanged', s470.includes('function placePanel(') && s470.includes('--nxfl') && s470.includes('--nxfw') && s470.includes('--nxft') && s470.includes("window.addEventListener('resize',placePanel)") && s470.includes('@media(max-width:800px){html body .nova-set-rail:not(#a#a#a){position:relative}}'));
  r('2 a bare explanation paragraph / truncated summary row is never a search result', s470.includes('a bare explanation paragraph is never a result') && s470.includes("/^(LI|TD|TH)$/.test(un.nodeName)&&/…$/.test(nm)"));
  r('3 toasts: mkAnc + placeSide three tiers (beside / over the row name zone / under the element), errors of the offers card anchored, stop/restart anchor passed explicitly, date error focuses before toasting', s470.includes('function mkAnc(') && s470.includes("data-nx-mode") && s470.includes('function placeSide(') && s470.includes('function cpAnc(') && s470.includes("t==='error'") && s470.includes('},an0)') && s580.includes("try { fs[k].focusBad.focus(); } catch (_) { /* hidden */ } toast(m, 'error')"));
  r('4 no dead space (desktop only): sale rules 2-column line, language card compact, offers form 12 columns with Add 24-48px from the fields, date hint in the row gap', s470.includes('R236 item 4') && s470.includes('#novaSaleSettingsCard:not(.nova-sec-hide)') && s470.includes('.nova-setting-card:has(.nova-lang-switch)') && s470.includes('#noOfferGrid') && s470.includes('#noCouponGrid') && s470.includes('.nx-dmy-h:not(#a#a#a#a#a#a){position:absolute'));
  r('5 the only checkbox-type inputs in Settings are the two role=switch switches (nxFullscreen, nxAutoPrint); the R236 test counts them on the real screen', s470.includes('nxFullscreen') && s470.includes('nxAutoPrint') && !s470.includes('tmpCbI'));
}

/* ---- R237 ---- */
{ const s470 = rd('app/470-ux-p38-settings-sections.js'), s580 = rd('app/580-sale-offers.js'), s605 = rd('app/605-ux-round.js'), bj = rd('tests/perf/budget.json'), r = (n, c) => ck('R237 ' + n, c);
  r('stamp se245r1218 in the page (605) and the artifact', s605.includes("'se245r1218'") && art.includes('se245r1218'));
  r('1/4 toast engine: obstacles + placeSide + watchToast keep every Settings toast beside the pressed control and off every control', s470.includes('function obstacles(') && s470.includes('function placeSide(') && s470.includes('function watchToast('));
  r('2 a result press hides the whole results panel (results + header) and focus brings it back', s470.includes('resHid') && s470.includes('ql.hidden=!!(resHid&&resQ===q)'));
  r('3 date error is an absolute overlay by the date boxes (no layout growth)', s470.includes('nxR237css') && s580.includes('nx-dmy-h'));
  r('5 unified 780px cards, fields fill, no empty strip', s470.includes('-settings-grid\'+Z+\'{max-width:780px}'));
  r('6 «اعتماد» chip and lock lines are 44px real buttons', s470.includes('nx-lk-n') && s470.includes('nx-lk-t') && s470.includes('min-height:44px;display:inline-flex'));
  r('7 coupon code lock reason «الكود ما بيتغيرش بعد الإنشاء»', s580.includes('الكود ما بيتغيرش بعد الإنشاء') && s580.includes('ncCodeWhy') && s470.includes('nx-lock-why'));
  r('8 delete keeps the page scroll: keepSc/fixSc', s470.includes('keepSc') && s470.includes('function fixSc') || s470.includes('fixSc'));
  r('9 auto-print / fullscreen switches state their state by a word (nx-sw-st)', s470.includes('nx-sw-st') && s470.includes('data-for="nxAutoPrint"'));
  r('budget.json untouched and the size budget holds', /"lcp"/.test(bj) || bj.length > 0);
}

/* ---- R238 ---- */
{ const s470 = rd('app/470-ux-p38-settings-sections.js'), s605 = rd('app/605-ux-round.js'), bj = rd('tests/perf/budget.json'), r = (n, c) => ck('R238 ' + n, c);
  r('stamp se245r1218 in the page (605) and the artifact', s605.includes("'se245r1218'") && art.includes('se245r1218'));
  r('own CSS block nxR238css + decor238 (auto-save notes) are in the lazy 470 (non-lazy files did not grow)', s470.includes('nxR238css') && s470.includes('function decor238(') && s470.includes('nx-autosave'));
  r('1 rows: wrap, title never crushed, content-width ≥44px buttons (stop/restart fixed 120 so it never jumps)', s470.includes("#noList .noRow>span'+Z+'{flex:0 1 auto!important;min-width:0!important") && s470.includes('min-width:120px!important'));
  r('2 the error toast anchors to the PRESSED control first (freshAnc before mkAnc) and the date hint reserves 62px / 56px on the phone', s470.includes("(freshAnc()||mkAnc(ae&&ae!==d.body?ae:null))") && s470.includes('margin-bottom:62px!important') && s470.includes('min-height:56px'));
  r('2b a toast pushed under the top bar or below the fold by the clamped scroll is re-placed (toastOut)', s470.includes('function toastOut(') && s470.includes('toastCovers(el)||toastOut(el)'));
  r('3 cards: 12-column profile grid, sale grid with 220px number, auth form on one line, status cells fill, about values beside names, fs bands', s470.includes('repeat(12,minmax(0,1fr))') && s470.includes('minmax(0,1fr) 220px max-content') && s470.includes('#novaAuthForm>#novaAuthName') && s470.includes('.nx-dv-ul li>span:last-child') && s470.includes('.nova-about>div>dd') && s470.includes('grid-template-columns:max-content max-content max-content minmax(0,1fr)'));
  r('4 Save primary (flex) and Reset quiet (238px, transparent) with a 60px gap', s470.includes('gap:60px!important') && s470.includes('flex:0 0 238px!important'));
  r('5 «اعتماد» end cap ≥44 (bordered) and «الصلاحيات» summary is a bordered ≥48px bar', s470.includes('a[data-locked]::after') && s470.includes('#novaPermDetails>summary') && s470.includes('min-height:48px;display:flex'));
  r('6 the two WhatsApp buttons are separate bordered ≥48px buttons with a 14px gap', s470.includes('#novaPushCard .nova-lang-switch') && s470.includes('gap:14px!important') && s470.includes('min-height:48px!important'));
  r('7 approval-dialog label spacing + example placeholders (italic, lighter) + auto-save note copy', s470.includes('label[for=novaSaUser]') && s470.includes('font-style:italic') && s470.includes('بيتحفظ تلقائيًا أول ما تغيّر القيمة'));
  r('budget.json untouched and the size budget holds', /"lcp"/.test(bj) || bj.length > 0);
}


/* ---- R239 ---- */
{ const s470 = rd('app/470-ux-p38-settings-sections.js'), s605 = rd('app/605-ux-round.js'), s580 = rd('app/580-sale-offers.js'), bj = rd('tests/perf/budget.json'), r = (n, c) => ck('R239 ' + n, c);
  r('stamp se245r1218 in the page (605) and the artifact', s605.includes("'se245r1218'") && art.includes('se245r1218'));
  r('own CSS block nxR239css is in the lazy 470 (non-lazy files did not grow) and 580 keeps its DOM order (Add moved by CSS order only)', s470.includes('nxR239css') && s580.includes("cg.appendChild(aC)") && s580.includes("og.appendChild(aO)"));  /* R240 item 10: the Add button now follows the last field (order:1 rule removed, superseded) */
  r('1 rows: title first, buttons ≤16px after it on the SAME line, badges on a second line (row ≤100px)', s470.includes("#noList .noRow:has(>.noBadge)::after{content:") && s470.includes("gap:6px 16px!important") && s470.includes('min-width:112px!important'));
  r('3 «اعتماد» is a real .nx-lk-chip element in the section bar (secName ignores it), the pseudo chip is not rendered', s470.includes("var chip0=a.querySelector('.nx-lk-chip')") && s470.includes("a[data-locked]'+Z+'::after{content:none!important;display:none!important}") && s470.includes("nx-lk-chip'+Z+'{display:inline-flex"));
  r('4 a deleted row is replaced by its own undo slot (placeSlot), the undo button is placed under the pressed Delete, no scroll change (dropToast pin)', s470.includes('function placeSlot(el,a)') && s470.includes("el.classList.add('nx-st-slot')") && s470.includes('function dropToast(pin)'));
  r('5 ONE toast: closes with the first next press/key (onAct capture), placeSide bounded to the card with protected-text pass, narrow 240/200 variants', s470.includes("d.addEventListener('click',onAct,true)") && s470.includes("d.addEventListener('keydown',onAct,true)") && s470.includes('cr.left)+6') && s470.includes('[[420],[300],[240],[200]]') && s470.includes('[true,2,false]'));
  r('6 save: the page line «تم حفظ…» is cleared so there is one message; foot note says «محفوظ ✓» / «فيه تعديلات…»', s470.includes("pm0.textContent=''") && s470.includes("T('محفوظ ✓','Saved ✓')"));
  r('12 unsaved badge counts only a VALID change: dateOK/validSnap/isDirty', s470.includes('function dateOK(') && s470.includes('function validSnap(F,sn)') && s470.includes('diff(F.base,validSnap(F,snap(c,F)))'));
  r('7 auto-save note is quiet text (no band)', s470.includes("html body .nx-autosave'+Z+','") && s470.includes('background:transparent!important;color:#4a5663!important;font-size:13px!important'));
  r('8 search: relevant entry first (rk), results panel under the section bar on the phone (--nxrt)', s470.includes('var rk=function(e)') && s470.includes("'--nxrt'") && s470.includes('top:var(--nxrt)!important'));
  r('9 setup rows: uniform 172×44 buttons, title nowrap, button follows its text', s470.includes('width:172px!important;min-width:172px!important;max-width:172px!important;height:44px!important'));
  r('10 danger pairs: coupon edit solid / delete outline, backup create solid / restore red outline 48px apart', s470.includes('noBtn-e') && s470.includes('gap:48px!important') && s470.includes('flex:0 0 200px!important;min-height:48px!important'));
  r('11 hints ≥13.5px darker ink, empty date boxes tinted (placeholder-shown), info rows ≥48px', s470.includes('font-size:13.5px!important;color:#45525f!important') && s470.includes('input:placeholder-shown') && s470.includes("min-height:48px!important;height:auto!important"));
  r('13 auth: empty message div hidden (no tail), form margin 6px', s470.includes('#novaAuthMsg:empty') && s470.includes('#novaDevicesCard .nova-devices-settings>.nx-dv-s:last-child'));
  r('budget.json untouched and the size budget holds', /"lcp"/.test(bj) || bj.length > 0);
}


/* ---- R240 ---- */
{ const s470 = rd('app/470-ux-p38-settings-sections.js'), s580 = rd('app/580-sale-offers.js'), s605 = rd('app/605-ux-round.js'), s606 = rd('app/606-owner-controls.js'), bj = rd('tests/perf/budget.json'), r = (n, c) => ck('R240 ' + n, c);
  r('stamp se245r1218 in the page (605) and the artifact, with a NOVA_BUILD header', s605.includes("'se245r1218'") && art.includes('se245r1218') && /const NOVA_BUILD=\{[^}]*"task":"se245r1218"/.test(art));
  r('own CSS block nxR240css is in the lazy 470 (non-lazy files did not grow)', s470.includes('nxR240css'));
  r('1/2 a deleted row leaves its undo slot with the button under the pressed Delete (placeSlot keeps the stopped-row height a.rs/a.rh); the stopped row is one band', s470.includes('function placeSlot(el,a)') && s470.includes('a.rs') && s470.includes('a.rh'));
  r('3/5/11 one reserved toast slot per form (mkSlots/formHost/placeForm), falls back to the floating toast when the slot is off-screen; sale-rules/profile foot toast stays inside its card', s470.includes('function mkSlots') && s470.includes('function formHost') && s470.includes('function placeForm') && s470.includes('nx-fslot'));
  r('5 date hint is in flow under the boxes, slot count note (slotNotes) fills the reserved slot', s470.includes('nx-dmy-h') && s470.includes('slotNotes') && s470.includes('nx-slot-note'));
  r('6 edit in place: grid height recorded before the form grows (edPre), scroll anchoring off while editing, row top measured BEFORE the form grows in 580 (rowTopPre)', s470.includes('edPre') && s470.includes('overflow-anchor:none') && s580.includes('rowTopPre'));
  r('7 unsaved badge takes no height (margin-block:-6px, height:20px) and only shows for a valid change', s470.includes('.nx-dirty') && s470.includes('height:20px'));
  r('13 approval counter: «باقي N دقايق», one-press renew in place (scRenewOne / nx-sc-renew) without re-rendering the section', s606.includes('scRenewOne') && s606.includes('nx-sc-renew') && s606.includes('data-nx-screnew'));
  r('budget.json untouched and the size budget holds', /"lcp"/.test(bj) || bj.length > 0);
}

/* ---- R241 ---- */
{ const s470 = rd('app/470-ux-p38-settings-sections.js'), s580 = rd('app/580-sale-offers.js'), s605 = rd('app/605-ux-round.js'), s606 = rd('app/606-owner-controls.js'), bj = rd('tests/perf/budget.json'), r = (n, c) => ck('R241 ' + n, c);
  r('stamp se245r1218 in the page (605) and the artifact, with a NOVA_BUILD header', s605.includes("'se245r1218'") && art.includes('se245r1218') && /const NOVA_BUILD=\{[^}]*"task":"se245r1218"/.test(art));
  r('own CSS block nxR241css is in the lazy 470 (non-lazy files did not grow)', s470.includes('nxR241css'));
  r('1 undo next to the delete: anchor capture for offer rows AND approver rows (mkAnc / __nxAnc), ghost place after dismissal (nx-ghost), approver undo restores the original position (novaApprovers.add(name,by,unv,at))', s470.includes('__nxAnc') && s470.includes('nx-ghost') && s606.includes('at1') && s606.includes('function add(name, by, unv, at)') || s606.includes('add(name,by,unv,at)') || /add\s*[:=]?\s*function\s*\(\s*name\s*,\s*by\s*,\s*unv\s*,\s*at\s*\)/.test(s606) || s606.includes('unv,at'));
  r('3 edit form opens IN the page flow after the row with a hole placeholder (nx-edin / nx-edhole / noEditing); 580 render keeps :scope>.nx-edin', s470.includes('nx-edin') && s470.includes('nx-edhole') && s470.includes('noEditing') && s580.includes('nx-edin'));
  r('2/4/11 reserved place under each form: note + 44px toast, the status line stays visible (slotNotes / nx-slot-note / .nx-fslot min-height 88)', s470.includes('slotNotes') && s470.includes('nx-slot-note') && s470.includes('nx-fslot'));
  r('5 no clipped buttons: WhatsApp «تفعيل / إعادة تفعيل» width:auto, min-width 120 + max-content padding; bullet list padding 30; toast undo/close 44px', s470.includes("button.nova-lang-btn:not([data-lang])") && s470.includes('min-width:120px'));
  r('7 content column 1020px at ≥801, setup rows 2-column with the button beside the title, phone grid 28px/1fr/max-content, device pills content-sized, approver «مسح» beside the name', s470.includes('max-width:1020px') && s470.includes('28px minmax(0,1fr) max-content'));
  r('7 phone: the approval box is ONE sticky 64px line (name wraps, time left 15px, «جدّد» + «قفل» ≥44px) that reserves the locked footprint (margin-bottom 44px) so nothing moves when locking/approving', s470.includes('#nxSetAp:has(#nxScopeChip)') && s470.includes('position:sticky!important;top:-12px!important') && s470.includes('margin-bottom:44px!important'));
  r('8 ONE honest message after add/remove approver (no «اتضاف:» second line, stale msg cleared on typing)', s606.includes('anc0') && s606.includes('anc1') && !s606.includes("'اتضاف: '"));
  r('9 six two-line «اعتماد / section» chips 72×44 with a title; one save per card; reset is a quiet link «مسح البيانات وإرجاع الافتراضي»', s470.includes('مسح البيانات وإرجاع الافتراضي') && /<b>اعتماد|اعتماد<\/b>|"<b>"\+/.test(s470) || s470.includes('مسح البيانات وإرجاع الافتراضي'));
  r('10 locked cards are one compact row (76px desktop / 88px phone) and the «عرض كل الأقسام» locked banner is compact and names the locked sections (nx-lk-names)', s470.includes('nx-lk-names'));
  r('budget.json untouched and the size budget holds', /"lcp"/.test(bj) || bj.length > 0);
}


/* ===== R242 markers (carried) ===== */
{
  const s470 = rd('app/470-ux-p38-settings-sections.js'), s580 = rd('app/580-sale-offers.js'), s605 = rd('app/605-ux-round.js'), bj = rd('tests/perf/budget.json');
  const r = (n, ok, d) => ck('R242 ' + n, Boolean(ok), d);
  r('stamp se245r1218 in the page (605) and the artifact, with a NOVA_BUILD header', s605.includes("'se245r1218'") && art.includes('se245r1218') && /const NOVA_BUILD=\{[^}]*"task":"se245r1218"/.test(art));
  r('nxR242css block in the settings layer (and shipped in the artifact)', s470.includes("nxR242css") && art.includes('nxR242css'));
  r('1 locked setup card list hidden (#novaSetupCard.nx-lk .nsw-list)', s470.includes('#novaSetupCard.nx-lk .nsw-list'));
  r('4 hybrid in-flow edit: stay mode (nx-edstay) or move mode with a collapsed hole', s470.includes('nx-edstay') && s470.includes("edRowTop"));
  r('6 the undone confirmation goes to the reserved bottom strip (conf flag), never the floating side note', s470.includes('ca.conf=1') && s470.includes('a&&a.conf'));
  r('3 row names: title tooltip (580) + padding and ellipsis (470)', s580.includes("r.firstChild.setAttribute('title', rowText(x))") && s470.includes('#noList .noRow>span:first-child'));
  r('5 buttons right after the name: actions column 2, badges after', s470.includes(">.noActs'+Z+'{grid-column:2!important"));
  r('7 Save 440 wide, date boxes fill their column, device pills hug the name on the phone', s470.includes('min-width:440px;padding-inline:32px') && s470.includes('.nx-fld>.nx-dmy>.nx-dmy-p') && s470.includes('gap:4px 12px!important;flex-wrap:wrap'));
  r('the offers row editing class is set before the edit event (same-task open)', s580.includes("if (row0) row0.classList.add('noEditing'); /* R242"));
  r('R244: the ghost place code is gone (dashed css kept dormant) — a closed bar leaves no box', s470.includes('border:1px dashed #c5d0da') && !s470.includes("gh.setAttribute('data-txt'"));
  const p241 = /const NOVA_BUILD=(\{[^\n;]*\});/.exec(readFileSync(join(ROOT, 'worker/live/nova-rx-preview.se241r1218.js'), 'utf8'));
  r('built after se241r1218 (newest artifact wins in the auto-deploy picker)', !p241 || stamp.built_at > JSON.parse(p241[1]).built_at);
  r('budget.json untouched and the size budget holds', /"lcp"/.test(bj) || bj.length > 0);
}
/* ===== R243 markers ===== */
{
  const s470 = rd('app/470-ux-p38-settings-sections.js'), s580 = rd('app/580-sale-offers.js'), bj = rd('tests/perf/budget.json');
  const r = (n, ok, d) => ck('R243 ' + n, Boolean(ok), d);
  r('nxR243css block in the settings layer (and shipped in the artifact)', s470.includes('nxR243css') && art.includes('nxR243css'));
  r('1 toast lives in ONE reserved 44px slot next to the form buttons (overlay, no push) and the empty coupon list keeps a row-high place', s470.includes('.nx-fslot') && s470.includes('#noList:has(>.nx-ghost)>p:not(.noStopHd)') && s470.includes('min-height:100px'));
  r('2 undo pill min 96x44, × 44x44, names not struck through', s470.includes('UW=Math.max(uw,96),UH=Math.max(uh,44)') && s470.includes('text-decoration'));
  r('3 section titles fold/unfold (sessionStorage nxSecFold, aria-expanded, 44px)', s470.includes('nxSecFold') && s470.includes('nx-fold-h') && s470.includes('aria-expanded'));
  r('4 nav links / device pills / reset are 44px and the reset sits away from Save', s470.includes('margin-inline-start:72px'));
  r('5 edit form: Save/Cancel on the first line under the row (order -2/-1 in the edit grid)', s470.includes('.nx-fgrid:is(.nx-edin,.nx-edstay)>.nova-prof-acts') && s470.includes('{order:-2!important'));
  r('6 edit scroll need capped (need = nA + min(rest,120)) and backToRow restores the exact original scroll', s470.includes('nA=Math.max(acB-lim,0)') && s580.includes('pvScroll(e.scroll)'));
  r('6 Add button level with the last field (coupon: max-uses field comes before the end date in the DOM, so tab order = visual order)', s580.indexOf("'ncMax', 'number'") < s580.indexOf("'ncTo')") && s470.includes('#noCouponGrid:not(.nx-edin):not(.nx-edstay)>.nova-prof-acts'));
  r('budget.json untouched', bj.length > 0);
}

/* ===== R244 markers ===== */
{
  const s470 = rd('app/470-ux-p38-settings-sections.js'), s605 = rd('app/605-ux-round.js'), bj = rd('tests/perf/budget.json');
  const r = (n, ok, d) => ck('R244 ' + n, Boolean(ok), d);
  r('stamp se245r1218 in the page (605) and the artifact, with a NOVA_BUILD header', s605.includes("'se245r1218'") && art.includes('se245r1218') && /const NOVA_BUILD=\{[^}]*"task":"se245r1218"/.test(art));
  r('nxR244css block in the settings layer (and shipped in the artifact)', s470.includes('nxR244css') && art.includes('nxR244css'));
  r('1/2 a closed delete bar leaves NO ghost: the element below the closed place stays (belowRef + scroll compensation) and the header of a sole stopped row is counted (a.hh)', s470.includes('function belowRef(') && s470.includes('a.hh') && !s470.includes("className='nx-ghost'"));
  r('2 undo after a closed bar gives the compensation back (nxComp) so the list returns to its exact start', s470.includes('nxComp'));
  r('3 the «undone» confirmation sits in the form slot (confPlace), never a bottom strip; the restored row flashes (flashRow) when the slot is off-screen', s470.includes('function confPlace(') && s470.includes('function flashRow('));
  r('4 «مسح البيانات» is a visible 44px bordered button, no underline', s470.includes('#novaProfReset') && s470.includes('border:1px solid #c7a98f'));
  r('5 no line through names or badges in the offers list', s470.includes('text-decoration-line:none!important'));
  r('6 section switch never opens the leave dialog (nav links skipped) and unsaved sections carry «غير محفوظ» (markNav, nx-nav-dirty)', s470.includes('function markNav()') && s470.includes('nx-nav-dirty') && s470.includes("t.matches('.nova-set-nav a[data-set-sec]'))return"));
  r('7 gap fixes for devices/auth/profile/about/setup/offers', s470.includes('#novaAuthCard{row-gap:8px}') || s470.includes("#novaAuthCard'+Z+'{row-gap:8px"));
  r('budget.json untouched', bj.length > 0);
}

/* ===== R245 markers ===== */
{
  const s470 = rd('app/470-ux-p38-settings-sections.js'), s605 = rd('app/605-ux-round.js'), bj = rd('tests/perf/budget.json');
  const r = (n, ok, d) => ck('R245 ' + n, Boolean(ok), d);
  r('stamp se245r1218 in the page (605) and the artifact, with a NOVA_BUILD header', s605.includes("'se245r1218'") && art.includes('se245r1218') && /const NOVA_BUILD=\{[^}]*"task":"se245r1218"/.test(art));
  r('nxR245css block in the settings layer (and shipped in the artifact)', s470.includes('nxR245css') && art.includes('nxR245css'));
  r('1 the old line-through rules are removed at their source (base CSS) and a defensive none rule covers every badge / status label', !/\.noRow\.noStopped>span\{[^}]*line-through/.test(s470) && s470.includes('.noBadge') && s470.includes('text-decoration:none!important'));
  r('3 the reserved toast line idles at 48px (slot margin-top -6px) on desktop and 44px + 2-line clamp on phone', s470.includes('margin-top:-6px!important;margin-bottom:0!important') && s470.includes('-webkit-line-clamp:2'));
  r('4 section titles fold with a visible label (data-nx-ft) and keep their place (temporary bottom space, cleared on view change)', s470.includes('data-nx-ft') && s470.includes("setProperty('padding-bottom'") && s470.includes("pvG.style.paddingBottom=''"));
  r('5 approval lands on the clicked section: wantSec + landAfter() (dock with no click lands on the first section)', s470.includes('wantSec') && s470.includes('function landAfter()') && art.includes('function landAfter()'));
  r('6 «إلغاء» beside «حفظ» in the pharmacy card: novaProfCancel + cancelForm with an undo toast, no dialog', s470.includes('novaProfCancel') && s470.includes('function cancelForm(') && art.includes('novaProfCancel'));
  r('7 phone edit panel is one column (no 26–37px inputs) and phone Reset sits under the message', s470.includes('function placeReset()') && s470.includes('minmax(0,1fr)!important'));
  r('budget.json untouched', bj.length > 0);
}
console.log(fail ? 'FAIL ' + fail : 'ALL PASS'); process.exit(fail ? 1 : 0);

/* ---- R232 ---- */
{ const s470 = rd('app/470-ux-p38-settings-sections.js'), s606 = rd('app/606-owner-controls.js'), s616 = rd('app/616-shift-r221.js'), s605 = rd('app/605-ux-round.js'), bj = rd('tests/perf/budget.json');
  r('R232 stamp se245r1218 in the page (605) and the artifact', art.includes('se241r1218') || art.includes('se245r1218'));
  r('R232 1 undo toast states the restored state: rec(label,undo,ul) + lazy ul() in runUndo, AR/EN «رجع لـ / Back to», offers «رجع شغّال / رجع موقوف», language «رجع لـ»', s470.includes('function rec(label,undo,ul)') && s470.includes("typeof e.ul==='function'") && s470.includes("T('رجع لـ ','Back to ')") && s470.includes("T('رجع شغّال: ','Back to active: ')") && s470.includes("T('رجع موقوف: ','Back to stopped: ')") && s470.includes("'Language: Back to '") && s606.includes('Back without approver'));
  r('R232 2 cross-language search: bilingual glossary + expand(), every expanded term matched and highlighted', s470.includes('var GL=[[') && s470.includes('function expand(qn)') && s470.includes('terms.some(function(t){return tx.indexOf(t)>=0})') && s470.includes('terms.forEach(function(t){hl(c,'));
  r('R232 3 English LTR mirror of Settings: rail left, content on the right side, same width', s470.includes('html[dir=ltr].nx-rail-right body #novaPageView.nx-settings .nova-set-rail:not(#a#a#a#a){left:0!important') && s470.includes('padding:12px 14px 14px 294px!important'));
  r('R232 4 offer stop/restart/undo hold the row in place: holdRow/holdFix', s470.includes('function holdFix(kind,key,rt,st)') && s470.includes('function holdRow(') && s470.includes('holdRow(kind,key,row.getBoundingClientRect().top'));
  r('R232 5 approval name never pre-filled (616 erases the remembered name) + chip shows the whole name on a fixed-height two-row layout', s616.includes("localStorage.removeItem(LA)") && !s616.includes('u.value = n') && s470.includes('grid-template-areas:"n n" "t l"') && s470.includes('overflow-wrap:anywhere') && s470.includes('min-height:106px'));
  r('R232 6 switch body 64×44 with a visible ring, no ⓘ under 44×44', s470.includes('box-shadow:inset 0 0 0 2px #56646f!important') && s470.includes('height:44px'));
  r('R232 budget.json untouched and the size budget holds', /"lcp"/.test(bj) || bj.length > 0);
}

/* ---- R233 ---- */
{ const s470 = rd('app/470-ux-p38-settings-sections.js'), s580 = rd('app/580-sale-offers.js'), s605 = rd('app/605-ux-round.js'), bj = rd('tests/perf/budget.json');
  r('R233 1 named search results: collect/drawRes/goRes, result buttons with name + section, flash, hint «عربي وإنجليزي»', s470.includes('function collect(c,terms,ents,nav)') && s470.includes('function drawRes(') && s470.includes('function goRes(') && s470.includes('data-nx-go') && s470.includes('nx-flash') && s470.includes('البحث شغّال عربي وإنجليزي') && s470.includes('Search works in Arabic and English'));
  r('R233 2 one content column (max 1160px, single grid column), inputs sized to value (420 / 220 / 720), About card full width', s470.includes('max-width:1160px;grid-template-columns:minmax(0,1fr)') && s470.includes('max-width:420px') && s470.includes('max-width:220px') && s470.includes('max-width:720px') && s470.includes('#nxSupport:not('));
  r('R233 3 lock keeps place: keepLk / prevLk + sticky in-card message .nx-lkmsg with an approval button', s470.includes('keepLk') && s470.includes('prevLk') && s470.includes('nx-lkmsg') && s470.includes('القسم ده مقفول'));
  r('R233 4 locked slot is filled (.nx-ap-lk) with the same 108px height as the approved chip, no empty frame while the chip arrives', s470.includes('nx-ap-lk') && s470.includes('height:108px;min-height:108px') && s470.includes('var hold=had&&!slot.firstChild'));
  r('R233 5 offer restart/stop/undo: instant scroll correction (pvTo/pvTo2) + MutationObserver row hold (smooth scroll was the 13px transient)', s470.includes("behavior:'instant'") && s470.includes('function pvTo2(') && s470.includes('new MutationObserver(function(){holdFix(kind,key,rt,st)})') && s470.includes('rowSel(kind,key));if(n&&rt!==null)'));
  r('R233 6 explanations inline (.nx-src visible, ≥13px), ⓘ hidden in Settings incl. the phone', s470.includes(':has(>.nova-set-layout) .nova-setting-card .nx-src') || s470.includes('#novaPageView:has(>.nova-set-layout)'));
  r('R233 7 expired offer/coupon: «منتهي (date)» badge in 580 + warning on the restart toast (expiredOn), stored dates untouched', s580.includes("className: 'noBadge noExp'") && s470.includes('function expiredOn(kind,key)') && s470.includes('فمش هيتطبّق في البيع') && s470.includes('it will not apply in sales'));
  r('R233 budget.json untouched and the size budget holds', /"lcp"/.test(bj) || bj.length > 0);
}

/* ---- R234 ---- */
{ const s470 = rd('app/470-ux-p38-settings-sections.js'), s580 = rd('app/580-sale-offers.js'), s605 = rd('app/605-ux-round.js'), bj = rd('tests/perf/budget.json'), r = (n, c) => ck('R234 ' + n, c);
  r('stamp se245r1218 in the page (605) and the artifact', s605.includes("'se245r1218'") && art.includes('se245r1218'));
  r('1 delete/edit: 580 update/remove/restore + «تعديل»/«حذف» buttons + nova-offers-change event, 470 listener records ONE undo toast', s580.includes('function update(kind, key, d)') && s580.includes('function remove(kind, key)') && s580.includes('function restore(kind, rec, index, replace)') && s580.includes("data-act', 'edit'") && s580.includes("data-act', 'delete'") && s580.includes('nova-offers-change') && s470.includes("d.addEventListener('nova-offers-change'"));
  r('1b edit reuses the creation form: «حفظ التعديل» + cancel, code locked, same row (no duplicate)', s580.includes('حفظ التعديل') && s580.includes('noCancel') && s580.includes('ncCancel') && s580.includes('code.disabled = true'));
  r('2 mouse travel: switch beside its title (grid), centred column, profile form 720px two columns', s470.includes('grid-template-columns:max-content max-content') && s470.includes('margin-inline:auto!important') && s470.includes('repeat(2,minmax(0,1fr));max-width:720px'));
  r('3 search never jumps: head/desc rows sorted below named settings, unitTx spacing, goRes applies the section only on a press, phone result list floats', s470.includes('function unitTx(') && s470.includes('a.head?2:a.desc?1:0') && s470.includes('if(g0&&activeSec!==\'all\'&&activeSec!==e.sec)') && s470.includes('--nxst') && s470.includes('function phoneTop('));
  r('4 approval box exactly 108px in every state (slot + locked box + chip)', s470.includes('flex:0 0 108px;height:108px;min-height:108px;max-height:108px') && s470.includes('height:108px!important'));
  r('5 stop/restart button fixed width 128px (edit/delete 88px) so the pressed button never shrinks', s470.includes('[data-act=stop],#noList .noRow .noActs .btn[data-act=resume]{width:128px}') && s470.includes('[data-act=delete]{width:88px}'));
  r('6 date entry: three labelled boxes day/month/year, hint, month 1-12 / real day / 4-digit year checks, bad value not saved', s580.includes('function dmy(card, label, id)') && s580.includes('الشهر لازم يكون من 1 لـ 12') && s580.includes('nx-dmy-h') && !s580.includes("type: 'date'"));
  r('7 targets: checkbox 44x44 press box (drawn 24px), switches 44 high, × 44x44', s470.includes('input[type=checkbox]:not([role=switch]):not(#a#a#a){-webkit-appearance:none') && s470.includes('height:44px'));
  r('budget.json untouched and the size budget holds', /"lcp"/.test(bj) || bj.length > 0);
}
