// Preview artifact dl162r1218 (page stamp «dl162r1218») = dl156r1218 + R157 (delivery screen, rush cashier 1 of 4, all the rest again): undo for the driver collection (partial and full) + Ctrl+Z, the lock question for every panel, Escape keeps what was typed, 48px visible boxes (mouse-measured), a fixed search ×, a delivered card stays in its place, one reason line, an approver-name example. Built with tools/build-preview-refresh.mjs.
// Rollback: dl161r1218. No deploy, no network.
// Run: node tests/unit/artifact-dl162r1218.check.mjs
import { readFileSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { splitTags, check as splitCheck } from '../../tools/split-index.mjs';
import { buildWaLite } from '../../tools/build-wa-lite.mjs';

const ROOT = fileURLToPath(new URL('../..', import.meta.url));
const ART = join(ROOT, 'worker/live/nova-rx-preview.dl162r1218.js');
const BASE = join(ROOT, 'worker/live/nova-rx-preview.fb106r1218b.js');
const PREV = join(ROOT, 'worker/live/nova-rx-preview.dl161r1218.js');
let fail = 0; const ck = (n, ok, d = '') => { console.log((ok ? 'PASS ' : 'FAIL ') + n + (ok ? '' : ' -> ' + d)); if (!ok) fail++; };
const rd = (f) => readFileSync(join(ROOT, f), 'utf8');
const art = readFileSync(ART, 'utf8'), base = readFileSync(BASE, 'utf8');

execFileSync(process.execPath, ['--check', ART]); ck('node --check', true);
const stampMatch = /const NOVA_BUILD=(\{[^\n;]*\});/.exec(art);
const stamp = stampMatch ? JSON.parse(stampMatch[1]) : null;
ck('NOVA_BUILD stamp present with built_at, main_sha, task=dl162r1218', Boolean(stamp && stamp.built_at && stamp.main_sha && stamp.task === 'dl162r1218'));
const bs = /const NOVA_BUILD=(\{[^\n;]*\});/.exec(base); const bstamp = bs ? JSON.parse(bs[1]) : null;
const pv = /const NOVA_BUILD=(\{[^\n;]*\});/.exec(readFileSync(PREV, 'utf8')); ck('built after fb112r1218 (newest artifact wins in the auto-deploy picker)', !pv || stamp.built_at > JSON.parse(pv[1]).built_at);
ck('built after fb106r1218b (newest artifact wins in the auto-deploy picker)', !bstamp || stamp.built_at > bstamp.built_at, JSON.stringify([stamp && stamp.built_at, bstamp && bstamp.built_at]));

const dir = mkdtempSync(join(tmpdir(), 'dl162r1218-'));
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
ck('service worker precaches the files and the build stamp is the new one', rd('sw.js').includes('"/purchase-intel.js"') && rd('sw.js').includes('"/supplier-accounts.js"') && rd('app/605-ux-round.js').includes("'data-nx-build', 'dl162r1218'"));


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
ck('item 11: the approval is held while a collect is open, countdown on the head, re-approval prefill support kept in the dialog (R159 stops sending it)', oc.includes('hold:') && sa.includes('opts.prefill') && dl.includes('nxDlvSes'));
ck('R156 item 1: order number in any form (S-000154 · 000154 · #154 · 154) + partial mobile', dl.includes('function ordCore') && dl.includes('جزء منه كفاية'));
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
ck('R158 item 2: any real activity (press/key/wheel) pushes a short approval back to the full window; silence alone locks', oc.includes('touch: function (sc)') && dl.includes('function actTouch') && dl.includes('k.touch(k.scope())'));
ck('R158 item 3: the toast with undo stays 20 s (>= 15 s)', dl.includes("var u15 = !!undo && kind !== 'error'") && dl.includes('20000'));
ck('R158 item 4: first press on the session buttons acts on press-down; the lock question survives the transient empty panel', dl.includes('PDSEL') && dl.includes('ASKGAP') && dl.includes("(sideOf() || CS ? 'f' : '')"));
ck('R158 item 5: card actions grouped (details inside the actions row) and the collection submit next to the amount', dl.includes("c.querySelector('.dlv-job-acts') || c.querySelector('.dlv-job-main')") && dl.includes('.nx-fg{order:2}'));
ck('R158 item 6: the prefilled collection amount is focused and fully selected', dl.includes('ai0.focus(); ai0.select();'));
ck('R158 item 7: ledger line keeps names whole and attributes an undo to who approved it', dl.includes('function apNow') && dl.includes('nx-ll bdi') && dl.includes('nx-lp'));
ck('R158 item 8: one calm server line (status + count + one retry)', dl.includes('nx-sv-t') && dl.includes('مستنية المزامنة'));
ck('R158 item 9: PIN/password never kept in the typed-values store', dl.includes("e.target.name === 'pin'"));
ck('R158 item 1: server driver history shows the compensating line linked to the original (driver/ledger)', dl.includes('function srvLedgerPaint') && readFileSync(join(ROOT, 'backend/src/delivery-trips.js'), 'utf8').includes('driver/ledger'));
ck('R159 item 1: the bottom-panel room is always reserved, the strip has one hard height, a redraw is decorated in the same frame', dl.includes('.nova-dlv .dlv-main{padding-bottom:288px}') && dl.includes('height:64px!important') && dl.includes('function dlvSync'));
ck('R159 item 2: order-collection confirm sits next to the amount', dl.includes('grid-template-columns:200px auto minmax(0,1fr)'));
ck('R159 item 3: the reversed original is marked (struck + «اتراجع عنه») in the local and the server history', dl.includes('nx-und') && dl.includes("'اتراجع عنه'"));
ck('R159 item 4: locked cards = open cards height, search reads while locked, one card per server order (no second card on top)', dl.includes('height:184px;min-height:184px') && dl.includes("nx-sq-on") && dl.includes("j.status === 'delivered' && !j.srv") && dl.includes('data-nx-ldel'));
ck('R159 item 5: the primary action inside the details panel', dl.includes('nx-dt-do') && dl.includes('key2'));
ck('R159 item 6: the door amount mirrored as a register cash tender is not a red alarm', dl.includes('dup = paid; paid = 0') && dl.includes('تحصيل الباب متسجّل كاش كمان'));
ck('R159 item 7: the approver name is never prefilled', !oc.includes('o.prefill = lastAp'));
ck('R159 item 8: every press / key / input / wheel refreshes the countdown at once', dl.includes('n - ACTT < 120') && dl.includes("['pointerdown', 'keydown', 'input', 'wheel']"));
ck('R159 item 9: driver sign-in code masked with an optional show toggle', dl.includes('function pinMask') && dl.includes('data-nx-pinshow'));
ck('R160 item 1: a driver card has one height (to-collect line always, button slot + 3-line history box reserved), rail top block one height, undo button first in the strip message', dl.includes("'<span>' + T('هيحصّل', 'To collect')") && dl.includes('nx-ph48') && dl.includes('height:246px;min-height:246px;max-height:246px') && dl.includes('height:144px;min-height:144px;max-height:144px') && dl.includes('.nx-sy>.nx-sy-u{order:-1'));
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
ck('R162 4: the add-driver code survives Escape / cancel / redraw (masked on re-open), dropped by a lock or a saved driver only', dl.includes("PINV.show = false; }") && dl.includes("K().blind('drv')) PINV = null") && !dl.includes('Date.now() - PINV.at > 1500'));
ck('R162 5: panels are as wide as their content, help line under the field, buttons last', dl.includes('width:min(640px,calc(100vw - 330px))') && dl.includes('.dlv-form .dlv-row{order:3}') && dl.includes('#nxDock[data-mode=t]{width:min(900px'));
ck('R162 6: the card shows the total once, the split only when paid / credit, no «to collect 0» number', dl.includes('nx-eqc') && dl.includes('nx-zs') && !dl.includes("T('مدفوع — يتحصّل 0', 'Paid — to collect 0')"));
ck('R162 7: every collection line of the driver log has its own undo (one press) or says why not', dl.includes('data-nx-lundo') && dl.includes('انتهت مهلة التراجع (30 د)') && dl.includes('function lundo(match, reversed)'));
ck('R162 8: the approval countdown is a fixed-width 09:59 clock', oc.includes('w.__nxClk = clk') && dl.includes('data-nx-clk') && dl.includes('.nx-se-c{display:inline-block;box-sizing:border-box;width:3.3em'));
ck('size: budget ceiling untouched at 1,356,974', bj.size.totalJsCssBytes === 1356974);
console.log(fail ? 'FAIL ' + fail : 'ALL PASS'); process.exit(fail ? 1 : 0);
