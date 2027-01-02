/* NOVA Rx — OWNER-CONTROLS (R31, lazy). What the pharmacy owner asked of the sale screen:
   1 big discounts need a manager (same «موافقة المدير» dialog as the credit limit / void), and every discount shows on the invoice;
   2 more than 100 of one item needs an explicit confirmation window;
   3 stock + expiry on the search rows (near expiry marked, expired not sellable, unknown shown calmly once);
   4 credit limit next to the customer's debt, no credit without a limit unless a manager approves;
   5 the customer's new debt after a credit sale (card + receipt);
   6 an activity log (deleted line / cleared invoice / deleted held invoice / void / return / re-printed receipt);
   7 the cashier's name in the header, on the receipt and on every invoice row;
   9 every re-opened receipt is logged and marked «نسخة معاد طباعتها».
   The gates are called by app/120 (window.__nxG, fail CLOSED when this file did not load). Vanilla JS, no template literals. */
(function () {
  'use strict';
  if (window.__nx606) return; window.__nx606 = 1; // app/600 and the lazy loader can both inject this file: run it once
  var w = window, d = document;
  function $(id) { return d.getElementById(id); }
  function en() { try { return localStorage.getItem('nova-rx-language') === 'en'; } catch (e) { return false; } }
  function T(a, e) { return en() ? e : a; }
  function E(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (m) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]; }); }
  function r2(n) { return Math.round((Number(n) || 0) * 100) / 100; }
  function M(n) { return r2(n).toFixed(2); }
  function CUR() { return T(' ج.م', ' EGP'); }
  function J(k, def) { try { var v = JSON.parse(localStorage.getItem(k)); return v == null ? def : v; } catch (e) { return def; } }
  function who() { try { return String(w.novaWho ? w.novaWho() : ''); } catch (e) { return ''; } }

  /* ---------- 6 / 9. activity log ---------- */
  var AK = 'nova-rx-activity-v1';
  var KIND = {
    line: ['حذف سطر من الفاتورة', 'Line deleted'], clear: ['مسح الفاتورة', 'Invoice cleared'], held: ['حذف فاتورة معلّقة', 'Held invoice deleted'],
    cancel: ['إلغاء فاتورة', 'Invoice voided'], 'return': ['مرتجع', 'Return'], reprint: ['إعادة طباعة إيصال', 'Receipt re-printed'],
    disc: ['موافقة على خصم كبير', 'Big discount approved'], undo: ['تراجع', 'Undo'], open: ['اعتماد فتح باب (المدة مكتوبة في السطر)', 'Door approval (the duration is in the line)'], credit: ['تجاوز حد ائتمان بموافقة', 'Credit limit override approved'], drv: ['عهدة الطيارين / طيار باعتماد', 'Drivers cash / driver (approved)'], floatfix: ['تصحيح رصيد بداية الوردية (باعتماد)', 'Opening float corrected (approved)'], shclose: ['تقفيل وردية', 'Shift closing'], recount: ['إعادة عدّ الدرج (باعتماد وسبب)', 'Drawer recount (approved)'], cashchg: ['تغيير كاشير الوردية (باعتماد)', 'Cashier changed (approved)'], expense: ['مصروف من الدرج (باعتماد)', 'Drawer expense (approved)'], expvoid: ['إلغاء مصروف من الدرج (باعتماد)', 'Drawer expense cancelled (approved)'], shopen: ['فتح وردية', 'Shift opened'], shreopen: ['إعادة فتح وردية مقفولة (باعتماد وسبب)', 'Closed shift reopened (approved)'], shreason: ['استكمال تقفيل بسبب الفرق', 'Closing completed with a reason'], shprint: ['طباعة / معاينة تقرير وردية', 'Shift report printed / previewed'], apradd: ['إضافة معتمد معروف (باعتماد)', 'Known approver added (approved)'], limit: ['ضبط حد ائتمان باعتماد', 'Credit limit set (approved)'], qty: ['تأكيد كمية كبيرة', 'Big quantity confirmed']
  };
  function logAdd(rec) {
    try { var a = J(AK, []); if (!Array.isArray(a)) a = []; if (rec && !String(rec.by || '').trim()) rec.by = String(rec.ap || '').trim() || T('غير مسجّل', 'not recorded'); /* R213 10: no blank «by» */ a.unshift(rec); localStorage.setItem(AK, JSON.stringify(a.slice(0, 1000))); } catch (e) { /* the log is best effort; the action itself is never blocked by it */ }
  }
  /* R33: the newest undoable action (return / held delete / line delete) stays undoable from the activity log for the rest of the shift */
  function slotSet(o) { try { var sh = J('nova-rx-shift-v1', {}); o.sh = sh && sh.openedAt || 0; o.at = Date.now(); o.by = who(); localStorage.setItem('nova-rx-last-undo-v1', JSON.stringify(o)); } catch (e) {} sched(); }
  function slotGet() { try { var o = J('nova-rx-last-undo-v1', null), sh = J('nova-rx-shift-v1', {}); return o && sh && sh.openedAt && o.sh === sh.openedAt && !(Number(sh.closedAt) >= Number(sh.openedAt)) ? o : null; } catch (e) { return null; } }
  function slotClear() { try { localStorage.removeItem('nova-rx-last-undo-v1'); } catch (e) {} sched(); }
  var PAYIDS = ['nxP_cash', 'nxP_card', 'nxP_credit', 'nxP_wallet', 'nxW_wallet', 'nxW_instapay'];
  function payNow() { var o = {}; PAYIDS.forEach(function (i) { var e = $(i); if (e && e.value) o[i] = e.value; }); return o; } // R34: the typed amounts leave with the cleared invoice and come back with it
  function payBack(o) { if (!o) return; setTimeout(function () { Object.keys(o).forEach(function (i) { var e = $(i); if (e && e.value === '') { e.value = o[i]; e.dispatchEvent(new Event('input', { bubbles: true })); } }); }, 60); }
  function record(it) { // it = [kind, data, at]
    var k = it[0], x = it[1] || {}, ref = '';
    if (k === 'held' && x.rec) { slotSet({ k: 'held', rec: x.rec, ref: String(x.r || ''), a: x.a }); delete x.rec; }
    else if (k === 'line') slotSet({ k: 'line', ref: x.n + ' ×' + x.q, a: x.a });
    else if (k === 'clear') { slotSet({ k: 'clear', ref: x.n + T(' صنف', ' items'), a: x.a, pay: payNow(), snap: x.snap }); delete x.snap; }
    else if (k === 'undo' && /مسح الفاتورة|Invoice cleared/.test(String(x.r || ''))) { var sc = slotGet(); if (sc && sc.k === 'clear') { slotClear(); payBack(sc.pay); } }
    else if (k === 'undo' && /المعلقة/.test(String(x.r || ''))) { var sg = slotGet(); if (sg && sg.k === 'held') slotClear(); }
    else if (k === 'undo' && /^اتحذف/.test(String(x.r || ''))) { var sl = slotGet(); if (sl && sl.k === 'line') slotClear(); }
    if (k === 'held' && pendingHeldAp && !x.ap) x.ap = pendingHeldAp;
    if (k === 'line') ref = x.n + ' ×' + x.q;
    else if (k === 'clear') ref = x.n + T(' صنف', ' items');
    else if (k === 'held') ref = String(x.r || '') + (x.w ? ' · ' + T('علّقها ', 'held by ') + x.w : '');
    else ref = String(x.r || '');
    logAdd({ at: new Date(it[2] || Date.now()).toISOString(), by: x.by || who(), kind: k, ref: ref, amount: x.a == null || x.a === '' || !isFinite(Number(x.a)) ? null : r2(x.a), note: x.note || '', ap: x.ap || '', unv: !!x.unv, why: x.why || '', chg: x.chg || '', key: x.key || '' });
  }
  (function drain() { var q = w.__nxQ; w.__nxQ = { push: function (it) { try { record(it); } catch (e) {} } }; if (Array.isArray(q)) q.forEach(function (it) { try { record(it); } catch (e) {} }); })();
  w.novaActivity = { list: function () { return J(AK, []); }, add: function (k, x) { record([k, x, Date.now()]); } };

  function mgrNow() { try { var A = w.novaAuth, me = A && A.current && A.current(); return !!(me && (me.role === 'manager' || me.role === 'owner')); } catch (e) { return false; } }
  w.__nxBlind = function (sc) { return blind(sc); };
  /* R63 (owner): every money / permission door is approved ON ITS OWN for its own scope only, for 10 minutes. The approval is a name (unverified until real accounts exist) kept in this tab only (sessionStorage), is never reused by another scope, and leaving the scope locks it at once; «قفل» or the end of the 10 minutes locks the content immediately. */
  var ACC_KEY = 'nx-scope-acc', SC_KEY = 'nx-scope-ap', SC_TTL = 12 * 3600 * 1000, SC_SHORT = 10 * 60 * 1000, ACC_WARN = 2 * 60 * 1000, SCOPES = null, lastScope;
  function scRaw() { var r = null; try { r = localStorage.getItem(SC_KEY); } catch (e) {} if (r == null) { try { r = sessionStorage.getItem(SC_KEY); } catch (e) {} } return r; }
  function oldVerdictAp(n) { return /(^|[^A-Za-z0-9])R\d{2,3}([^0-9]|$)|\btest\b|اختبار|تجريب/i.test(String(n || '')); } /* R109 (Nova 1): an approval typed with a test / verdict label (e.g. «حكم R102») is a leftover of an old review round, not a person — it is dropped from the device the first time it is read, so the pill can never show a stale verdict */
  function scLoad() { if (!SCOPES) { SCOPES = {}; var dropped = false; try { localStorage.removeItem(SC_KEY); sessionStorage.removeItem(SC_KEY); } catch (e0) {} /* R213 9: NO approval survives a reload — the old orders approval (12 h) was kept in storage */ try { var raw = {}; Object.keys(raw || {}).forEach(function (k) { var o = raw[k]; if (FAM[k] && o && typeof o === 'object' && Date.now() < Number(o.exp) && (!o.sk || o.sk === shiftKey())) { if (oldVerdictAp(o.ap)) dropped = true; else SCOPES[k] = o; } }); } catch (e) { SCOPES = {}; } try { sessionStorage.removeItem(ACC_KEY); } catch (e) {} /* R133 (Nova owner 1): a reload LOCKS the accounts session (it used to survive 10 minutes and the invoices stayed readable): the opaque gate comes back and asks again; moving between the accounts sections without a reload never asks again until «قفل» or the 10 minutes end */ if (dropped) { try { scSave(); } catch (e) {} } } return SCOPES; } /* R73 (Nova 4): the STOCK approval is kept for THIS DEVICE (a new tab on the same device and shift opens without asking again) until the shift closes, «قفل» or its time ends; every other door (money / permissions) is still locked by a reload */
  try { w.addEventListener('storage', function (e) { if (e.key !== SC_KEY && e.key !== null) return; var cur = SCOPES; SCOPES = null; if (cur) { var fresh = scLoad(); Object.keys(cur).forEach(function (k) { if (!FAM[k]) fresh[k] = cur[k]; }); } }); } catch (e) {} /* a lock / expiry in one tab reaches the others */
  function scSave() { try { sessionStorage.removeItem(ACC_KEY); } catch (e) {} /* R213 9: approvals live in this page only (nothing is written): a reload, «قفل» or the 10 minutes end them */ }
  var FAM = { receiving: 1, purch: 1 }, STK = { products: 1, tools: 1 }; /* R96 (Nova): the ORDERS approval (receiving + purchase orders, up to 12 h, tied to the shift) no longer opens the stock: stock, purchase price and margin (stock page, item card, tools, import) are a SEPARATE short door — one approval for the stock family, 10 minutes, ends on shift close or «قفل», asked again after a reload */
  var ACC = { reports: 1, customers: 1 }; /* R118 (Nova): ONE approval covers the whole accounts session — summary, customers & debts, expenses, suppliers: moving between its sections never asks again, and its single expiry (10 min, ends on «قفل») asks once. Staff sales / invoices list / stock keep their own doors. */
  function famOf(sc) { return FAM[sc] ? FAM : STK[sc] ? STK : ACC[sc] ? ACC : null; }
  function scGet(sc) { var o = sc ? scLoad()[sc] : null; if (o && (!(Date.now() < o.exp) || (o.sk && shiftKey() !== o.sk))) { delete SCOPES[sc]; scSave(); o = null; } /* R70 (Nova): an approval lives for the whole shift (up to 12 h) or until an explicit lock; closing the shift ends it */ var fm = famOf(sc); if (!o && fm) Object.keys(fm).forEach(function (f) { var x = f !== sc ? scLoad()[f] : null; if (x && Date.now() < x.exp && (!o || x.exp > o.exp)) o = x; }); if (!o && sc === 'invoices') Object.keys(ACC).forEach(function (f) { var x = scLoad()[f]; if (x && Date.now() < x.exp && (!o || x.exp > o.exp)) o = x; }); /* R128 (Nova 5): the accounts approval also covers the invoices list while it lives (one way: an invoices-only approval never opens accounts) */ return o || null; }
  function durLabel(sc) { return T('10 دقايق (وبتخلص بزر «قفل» أو تحديث الصفحة' + (sc === 'shift' ? ' أو تقفيل الوردية' : '') + ')', '10 minutes (ends on «Lock» or a page reload' + (sc === 'shift' ? ' or the shift closing' : '') + ')'); } /* R92: ONE real duration per scope — the dialog text, the pill's clock and the log line all come from SC_TTL / SC_SHORT */
  function scOk(sc) { return !!(sc && scGet(sc)); }
  function scSet(sc, ap, unv, home) { scLoad()[sc] = { ap: ap, unv: !!unv, at: Date.now(), exp: Date.now() + SC_SHORT, home: home || null, sk: (FAM[sc] || STK[sc] || sc === 'shift') ? shiftKey() : '' }; scSave(); } /* R64: an approval belongs to the page it was given on (home): any other page drops it */
  /* R123 (Nova 8): ONE press renews the accounts approval for another 10 minutes, for the same approver (no new name, no window closed, nothing typed is touched) */
  function scRenewAcc() { var any = false, n = Date.now(); Object.keys(scLoad()).forEach(function (k) { var o = SCOPES[k]; if ((ACC[k] || k === 'drv') && o && n < Number(o.exp)) { o.exp = n + SC_SHORT; any = true; } }); if (any) { scSave(); try { var ss0 = w.__nxK.sess(); record(['open', { r: T('اعتماد صاحب / مدير — الحسابات', 'Owner / manager approval — accounts'), by: who(), ap: ss0.shAp, unv: ss0.unv, note: T('تجديد بضغطة قبل الانتهاء · المدة: 10 دقايق', 'renewed with one press before it ended · duration: 10 minutes') }, n]); } catch (e) { /* kept */ } } return any; }
  /* R240 (13): in Settings ONE press renews the current approval for another 10 minutes — same approver, nothing reloads, no field is touched */
  function scRenewOne(sc) { var o = sc ? scLoad()[sc] : null, n = Date.now(); if (!o || !(n < Number(o.exp))) return false; o.exp = n + SC_SHORT; scSave(); try { var ss0 = w.__nxK.sess(); record(['open', { r: T('اعتماد صاحب / مدير — ', 'Owner / manager approval — ') + (LB[sc] ? LB[sc][en() ? 1 : 0] : sc), by: who(), ap: ss0.shAp, unv: ss0.unv, note: T('تجديد بضغطة قبل الانتهاء · المدة: 10 دقايق', 'renewed with one press before it ended · duration: 10 minutes') }, n]); } catch (e) { /* kept */ } return true; }
  function scDropAll() { SCOPES = {}; scSave(); }
  function scKeep(home) { Object.keys(scLoad()).forEach(function (k) { if (SCOPES[k].home !== home) delete SCOPES[k]; }); scSave(); }
  function scDrop(sc) { if (sc && scLoad()[sc]) { delete SCOPES[sc]; scSave(); } }
  function scDropFam(sc) { var fm = famOf(sc); if (!fm) { scDrop(sc); return; } Object.keys(fm).forEach(function (f) { if (scLoad()[f]) delete SCOPES[f]; }); scSave(); }
  function shiftKey() { try { var s = J('nova-rx-shift-v1', {}) || {}, cl = J('nova-rx-shift-closings-v1', []), lc = Array.isArray(cl) && cl.length ? (Number(cl[cl.length - 1].at) || 0) : 0; return s.openedAt && !(Math.max(Number(s.closedAt) || 0, lc) >= Number(s.openedAt)) ? String(s.openedAt) : ''; } catch (e) { return ''; } }
  function curScope() { var b = d.body && d.body.dataset || {}, pg = b.activePage || 'sale', nv = b.novaView || ''; if (purchOpen()) return 'purch'; if (pg === 'sale') return null; if (pg === 'delivery') return 'drv'; if (pg === 'shift' || (pg === 'reports' && nv === 'shift')) return 'shift'; var lb = labelOf(pg, nv); return lb ? scopeOfLb(lb) : null; }
  /* R67 (item 1): the receiving screen lives inside an iframe of the purchases shell/page. That frame has its own empty memory, so it threw the user back to the sale screen. Inside that embed the door is the parent's: open when the parent holds the «receiving» or «purch» approval, or when the parent page has no gate at all (standalone purchases page). */
  function embedOk(sc) { try { if (sc !== 'receiving' || w.parent === w || !d.documentElement.classList.contains('nova-embed')) return false; var P = w.parent.__nxBlind; return typeof P !== 'function' || !P('receiving') || !P('purch'); } catch (e) { return false; } }
  function recvShell() { try { var f = d.getElementById('novaPurFrame'); if (!f) return false; var lc = f.contentWindow.location; if (/\/purchases/.test(lc.pathname)) return /^#receive/.test(lc.hash); return /#receive/.test(f.getAttribute('src') || ''); } catch (e) { return false; } } /* R67: «استلام طلبية» was approved on its own door: the shell opened on that section does not ask a second time */
  var COSTK = { recv: 1, retsup: 1, destroy: 1, rcvcancel: 1, supfix: 1 }; /* movements whose amount is a purchase cost: shown only under the accounts approval */
  function shiftRaw() { try { var q = JSON.parse(localStorage.getItem('nova-rx-shift-v1') || '{}') || {}, c = JSON.parse(localStorage.getItem('nova-rx-shift-closings-v1') || '[]'), l = Array.isArray(c) && c.length ? Number(c[c.length - 1].at) || 0 : 0; return { ok: !!(q.openedAt && q.cashier && !(Math.max(Number(q.closedAt) || 0, l) >= Number(q.openedAt))) }; } catch (e) { return null; } } /* R217 4: the shift module is lazy — before it loads, the closed-shift rule reads the same saved state, so «الوردية مقفولة» comes BEFORE any approval */
  function shiftLocked(sc) { if (w.parent !== w || (sc !== 'purch' && sc !== 'receiving')) return false; var SR = w.novaShiftReady ? w.novaShiftReady() : shiftRaw(); return !!(SR && !SR.ok); } /* R92: orders and receiving need an OPEN shift — a gate approval alone never opens them while the shift is closed */
  function shiftLockMsg() { try { if ($('nxShiftLock')) return; var dl = d.createElement('dialog'); dl.id = 'nxShiftLock'; dl.setAttribute('role', 'alertdialog'); dl.setAttribute('aria-labelledby', 'nxShiftLockT'); dl.dir = en() ? 'ltr' : 'rtl'; dl.style.cssText = 'max-width:520px;width:calc(100% - 40px);border:2px solid #d97706;border-radius:14px;padding:18px 20px;background:#fff;color:#1f2937;font:600 15px/1.7 Cairo,sans-serif'; dl.innerHTML = '<h3 id="nxShiftLockT" style="margin:0 0 8px;font:800 18px/1.4 Cairo,sans-serif;color:#8a4b00">' + T('الوردية مقفولة، افتح وردية الأول', 'The shift is closed — open a shift first') + '</h3><p style="margin:0 0 14px">' + T('الطلبات والاستلام مقفولين لحد ما تفتح وردية. الاعتماد بالاسم لوحده مبيفتحهمش. افتح الوردية من شاشة البيع (زر «افتح الوردية») وبعدين ارجع.', 'Orders and receiving stay shut until a shift is open. A name approval alone does not open them. Open the shift from the sale screen («Open shift»), then come back.') + '</p><button type="button" style="min-height:44px;padding:0 20px;border-radius:8px;border:0;background:#166534;color:#fff;font:800 15px Cairo,sans-serif;cursor:pointer">' + T('حسنًا', 'OK') + '</button>'; d.body.appendChild(dl); var cl = function () { try { dl.close(); } catch (e) {} dl.remove(); }; dl.querySelector('button').addEventListener('click', cl); dl.addEventListener('cancel', function (e) { e.preventDefault(); cl(); }); dl.showModal(); } catch (e) { toast63(T('الوردية مقفولة، افتح وردية الأول', 'The shift is closed — open a shift first')); } }
  function blind(sc) { if (sc === undefined) sc = curScope(); if (shiftLocked(sc)) return true; if (embedOk(sc)) return false; if (sc === 'purch' && purchOpen() && recvShell() && scOk('receiving')) return false; return !(mgrNow() || scOk(sc)); }
  function openDlg() { try { var q = d.querySelectorAll('#nx610M,.nx-dm,#nxActLog,#nxWhy,#novaItemWin,.nova-modal,dialog[open],[role=dialog],[aria-modal=true]'); for (var i = 0; i < q.length; i++) { var e = q[i]; if (e.id === 'novaSaUser' || e.closest('#novaSaUser,#novaSaleApproval')) continue; if (e.offsetParent !== null || (e.getClientRects && e.getClientRects().length)) return true; } } catch (e2) { /* kept */ } return false; }
  function ownerView() { // the log is for the pharmacy owner / manager (signed in, or an approval in the last 10 minutes)
    try { return !blind(); } catch (e) { return false; }
  }
  function fmtAt(iso) { try { return w.NovaFmt.formatDateTime(new Date(iso)); } catch (e) { return String(iso || ''); } }
  function openLog(only) {
    if ($('nxActLog')) return;
    try { pcostScan(); } catch (e0) { /* the log still opens */ }
    var prev = d.activeElement, a = J(AK, []); if (!Array.isArray(a)) a = [];
    if (only === 'inv') a = a.filter(function (r) { return (INVK.indexOf(r.kind) >= 0 && r.kind !== 'open' && r.kind !== 'crlimit' && r.kind !== 'cname' && r.kind !== 'pset' && true) || (r.kind === 'open' && /(نطاق|scope): products/.test(r.note || '')); }); /* R65 (Nova): the stock log = stock events only (+ the stock approvals); approvals of the other doors, settings and money exports stay in the full log inside Accounts; newest first */
    var ov = d.createElement('div'); ov.id = 'nxActLog'; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true'); ov.setAttribute('aria-labelledby', 'nxActLogT'); ov.dir = en() ? 'ltr' : 'rtl';
    var CT = { adj: 1, recv: 1, iedit: 1, icreate: 1, count: 1, retsup: 1, destroy: 1, clear: 1, merge: 1, priceimp: 1 };
    function noAmt(k) { /* R69 (Nova): a dash always carries its reason */
      var m = { rcvcancel: ['الفاتورة ما كانتش مسجّلة في حساب مورد', 'the invoice was not on a supplier account'], adj: ['تسوية كمية بدون سعر', 'quantity change, no price'], adjundo: ['تراجع عن كمية', 'quantity reversal'], iedit: ['تعديل بيانات بدون مبلغ', 'data change'], cat: ['تصنيف / مورد بدون مبلغ', 'category / supplier, no money'], pdel: ['حذف مسودة طلبية بدون مبلغ', 'draft removal, no money'], iarch: ['أرشفة بدون مبلغ', 'archive'], irest: ['استرجاع بدون مبلغ', 'restore'], recall: ['سحب تشغيلة بدون مبلغ', 'recall'], unrecall: ['إلغاء سحب بدون مبلغ', 'recall cancelled'], lotexp: ['تعديل صلاحية بدون مبلغ', 'expiry change'], count: ['الجرد كميات فقط', 'counts quantities only'], impt: ['الاستيراد أصناف وأسعار بدون كميات', 'items and prices, no quantities'], expt: ['تصدير بدون مبلغ', 'export'], iprint: ['طباعة بدون مبلغ', 'print'], ilim: ['حد/رف بدون مبلغ', 'limit / shelf'], pord: ['تكلفة غير معروفة للأصناف', 'unknown item costs'], merge: ['دمج بدون مبلغ', 'merge'], dupign: ['تجاهل بدون مبلغ', 'ignore'], ctrl: ['تحديد بدون مبلغ', 'flag'], cntcancel: ['إلغاء جرد بدون مبلغ', 'count cancelled'], open: ['اعتماد دخول بدون مبلغ', 'approval, no amount'] };
      var x = m[k]; return T('لا مبلغ: ', 'No amount: ') + (x ? (en() ? x[1] : x[0]) : T('الحركة دي ملهاش قيمة مالية', 'this event has no money value'));
    }
    var fxm = fxMap(); /* R95: purchase-price lines that were corrected are marked */
    var cxInv = {}; try { rcptRows().forEach(function (q) { if (q && q.cancelled) cxInv[String(q.invoice || '').trim() + '|' + String(q.supplier || '').trim()] = q.cancelled; }); } catch (e0) { cxInv = {}; } /* R93: a receive line whose invoice was cancelled later says so (the same status as the invoice list and its details) */
    function cxOf(r) { if (r.kind !== 'recv') return null; var m = /^(?:استلام فاتورة|Received invoice) (.*?)(?: — (.*))?$/.exec(String(r.ref || '')); return m ? cxInv[m[1].trim() + '|' + String(m[2] || '').trim()] || null : null; }
    function rowH(r) {
      if (/^sh(close|reason)$/.test(r.kind) && blind('shift')) r = Object.assign({}, r, { chg: T('التفاصيل مستنية اعتماد صاحب / مدير', 'The details wait for an owner / manager approval'), why: '', ref: String(r.ref || '').replace(/ [·—] (المتوقع|السبب|expected|Reason).*$/i, '') }); /* R216 */
      var kk = KIND[r.kind] || [r.kind, r.kind], cx = cxOf(r), fxr = r.kind === 'pcost' ? fxm[r.at] : null;
      return '<tr><td><bdi>' + E(fmtAt(r.at)) + '</bdi></td><td>' + E(r.by || '—') + '</td><td>' + E(en() ? kk[1] : kk[0]) + '</td><td dir="auto">' + E(r.ref || '') + (cx ? '<small class="nx-al-ap"><b>' + T('ملغية', 'Cancelled') + '</b> — ' + T('اتلغت بعد الاستلام (', 'cancelled after receiving (') + E(cx.by || '—') + T(' · اعتمد ', ' · approved by ') + E(cx.ap || '—') + ')</small>' : '') + (r.ap ? '<small class="nx-al-ap">' + T('اعتمد: ', 'Approved by: ') + E(r.ap) + (r.unv ? T(' (غير متحقق منه)', ' (not verified)') : '') + '</small>' : '') + (r.note && (/^(return|cancel|open)$/.test(r.kind) || /معتمد الجلسة|Session approver/.test(r.note)) ? '<small class="nx-al-ap">' + (r.kind === 'open' || /معتمد الجلسة|Session approver/.test(r.note) ? '' : T('السبب: ', 'Reason: ')) + E(r.note) + '</small>' : '') + (r.chg ? '<small class="nx-al-ap nx-al-long">' + (fxr ? '<del>' + E(r.chg) + '</del> <b class="nx-al-fix">' + T('مصحَّح', 'Corrected') + '</b> — ' + T('«قبل» الصح: «', 'the right «before»: «') + E(fxr.ok) + '» · ' + T('التصحيح: ', 'by ') + E(fxr.by || '—') + ' · ' + E(fmtAt(fxr.at)) : E(r.chg)) + '</small>' : '') + (r.why ? '<small class="nx-al-ap nx-al-long">' + T('السبب: ', 'Reason: ') + E(r.why) + '</small>' : '') + '</td><td>' + (r.amount == null ? '—<small class="nx-al-ap">' + E(noAmt(r.kind)) + '</small>' : COSTK[r.kind] && blind('reports') ? '<small class="nx-al-ap">' + T('باعتماد الحسابات', 'Accounts approval') + '</small>' : '<bdi>' + M(r.amount) + CUR() + '</bdi>') + (only === 'inv' && r.key && CT[r.kind] && w.novaControlled ? '<button type="button" class="nx-al-ctl" data-al-ctl="' + E(r.key) + '" data-al-nm="' + E(r.ref || '') + '">' + T('حدّد كمراقب', 'Mark controlled') + '</button>' : '') + '</td></tr>';
    }
    var tools = only === 'inv' ? '<div class="nx-al-tools" style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:6px 0"><input id="nxAlQ" type="search" placeholder="' + E(T('ابحث في السجل…', 'Search the log…')) + '" aria-label="' + E(T('بحث في السجل', 'Search the log')) + '" style="min-height:40px;padding:0 10px;border-radius:8px;border:1px solid #343b44;background:#0e1115;color:#e6edf3"><select id="nxAlT" aria-label="' + E(T('نوع الحركة', 'Event type')) + '" style="min-height:40px;border-radius:8px;border:1px solid #343b44;background:#0e1115;color:#e6edf3"><option value="">' + E(T('كل الأنواع', 'All types')) + '</option>' + Object.keys(a.reduce(function (m, r) { m[r.kind] = 1; return m; }, {})).map(function (k) { return '<option value="' + E(k) + '">' + E((KIND[k] || [k, k])[en() ? 1 : 0]) + '</option>'; }).join('') + '</select><label style="display:flex;gap:4px;align-items:center"><input type="checkbox" id="nxAlAp"> ' + E(T('أظهر الاعتمادات', 'Show approvals')) + '</label><button type="button" class="btn btn-secondary" id="nxAlX" style="min-height:40px">' + E(T('تصدير المعروض CSV', 'Export shown CSV')) + '</button><span id="nxAlN" role="status"></span></div>' : '';
    var rows = a.slice(0, 200).map(rowH).join('');
    var sg = slotGet(), ub = '', S0 = w.novaSales;
    if (sg && sg.k === 'return' && !(S0 && S0.returns && (S0.returns() || []).some(function (x) { return x.id === sg.id; }))) sg = null;
    if (sg && sg.k === 'line' && !w.__nxDel) sg = null;
    if (sg && sg.k === 'clear' && !(sg.snap && w.__nxRestoreCart)) sg = null;
    if (sg) ub = '<div class="nx-al-undo"><span>' + T('آخر عملية قابلة للتراجع: ', 'Last undoable action: ') + E((KIND[sg.k === 'return' ? 'return' : sg.k] || [sg.k, sg.k])[en() ? 1 : 0]) + ' ' + E(sg.ref || '') + (sg.a != null && isFinite(Number(sg.a)) ? ' — <bdi>' + M(sg.a) + CUR() + '</bdi>' : '') + '</span><button type="button" class="btn btn-secondary" data-al-undo>' + T('تراجع', 'Undo') + '</button></div>';
    ov.innerHTML = '<div class="nx-al-card"><h3 id="nxActLogT">' + (only === 'inv' ? T('سجل المخزون', 'Stock log') : T('سجل النشاط', 'Activity log')) + '</h3><p class="nx-al-sub">' + (only === 'inv' ? T('كل حركة مخزون: مين الكاشير، ومين اعتمد (بالاسم = غير متحقق منه)، والقيمة قبل وبعد، والسبب. السجل للقراءة فقط.', 'Every stock event: the cashier, who approved (a typed name = not verified), the value before and after, and the reason. Read-only.') : T('مين عمل إيه وإمتى: حذف سطر، مسح فاتورة، حذف معلّقة، إلغاء، مرتجع، إعادة طباعة إيصال، وموافقات المدير.', 'Who did what and when: deleted lines, cleared invoices, deleted held invoices, voids, returns, re-printed receipts and manager approvals.')) + '</p>'
      + ub + tools + '<div class="nx-al-body">' + (a.length ? '<table><thead><tr><th>' + T('الوقت', 'Time') + '</th><th>' + T('الكاشير', 'Cashier') + '</th><th>' + T('الحركة', 'Action') + '</th><th>' + T('الصنف / الفاتورة', 'Item / invoice') + '</th><th>' + T('المبلغ', 'Amount') + '</th></tr></thead><tbody>' + rows + '</tbody></table>' : '<p class="nx-al-empty">' + T('مفيش حركات متسجلة لسه.', 'Nothing logged yet.') + '</p>') + '</div>'
      + '<button type="button" class="btn btn-secondary nx-al-x" data-al-x>' + T('إغلاق', 'Close') + '</button></div>';
    d.body.appendChild(ov);
    if (only === 'inv') (function () {
      var q = ov.querySelector('#nxAlQ'), ty = ov.querySelector('#nxAlT'), ap = ov.querySelector('#nxAlAp'), nn = ov.querySelector('#nxAlN'), tb = ov.querySelector('tbody'), fl = a;
      function shown() { var s0 = String(q.value || '').trim().toLowerCase(); return a.filter(function (r) { if (!ap.checked && r.kind === 'open') return false; if (ty.value && r.kind !== ty.value) return false; if (s0 && (String(r.ref || '') + ' ' + String(r.by || '') + ' ' + String(r.ap || '') + ' ' + String(r.chg || '') + ' ' + String(r.why || '')).toLowerCase().indexOf(s0) < 0) return false; return true; }); }
      function draw() { fl = shown(); if (tb) tb.innerHTML = fl.slice(0, 500).map(rowH).join(''); nn.textContent = T('المعروض: ', 'Shown: ') + fl.length + T(' من ', ' of ') + a.length; }
      q.addEventListener('input', draw); ty.addEventListener('change', draw); ap.addEventListener('change', draw); draw();
      ov.querySelector('#nxAlX').addEventListener('click', function () {
        var rows2 = [[T('الوقت', 'Time'), T('الكاشير', 'Cashier'), T('الحركة', 'Action'), T('الصنف / الفاتورة', 'Item / invoice'), T('التفاصيل', 'Details'), T('اعتمد', 'Approved by'), T('المبلغ', 'Amount')]].concat(fl.map(function (r) { var kk = KIND[r.kind] || [r.kind, r.kind]; return [fmtAt(r.at), r.by || '', kk[en() ? 1 : 0], r.ref || '', [r.chg, r.why].filter(Boolean).join(' — '), r.ap || '', r.amount == null || (COSTK[r.kind] && blind('reports')) ? '' : r.amount]; }));
        if (w.__nx610dl) w.__nx610dl('nova-rx-stock-log-' + new Date().toISOString().slice(0, 10) + '.csv', rows2);
        try { ev('expt', { item: T('تصدير سجل المخزون', 'Stock log export'), chg: fl.length + T(' سطر · ', ' rows · ') + (ty.value ? (KIND[ty.value] || [ty.value, ty.value])[en() ? 1 : 0] : T('كل الأنواع', 'all types')) + (String(q.value || '').trim() ? ' · «' + q.value.trim() + '»' : ''), scope: 'products' }); } catch (e) { /* kept */ }
        nn.textContent = T('اتصدّر: ', 'Exported: ') + fl.length + T(' سطر', ' rows');
      });
      ov.addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('[data-al-ctl]'); if (!b) return; var key = b.getAttribute('data-al-ctl'), nm = b.getAttribute('data-al-nm'); act63({ scope: 'products', title: T('تحديد صنف كمراقب', 'Mark an item as controlled'), msg: nm, label: T('السبب (لازم يتكتب)', 'Reason (required)'), presets: ['صنف مراقب قانونًا'], ok: T('حدّد', 'Mark') }).then(function (r) { if (!r) return; try { w.novaControlled.setControlled(key, true, r.why); ev('ctrl', { item: nm, key: key, why: r.why, chg: T('اتحدد كمراقب من سجل المخزون', 'Marked controlled from the stock log') }); b.textContent = T('اتحدد ✓', 'Marked ✓'); b.disabled = true; } catch (er) { /* kept */ } }); });
    })();
    function close() { d.removeEventListener('keydown', onKey, true); if (ov.parentNode) ov.parentNode.removeChild(ov); try { if (prev && prev.focus) prev.focus(); } catch (e) {} }
    function onKey(e) { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(); } else if (e.key === 'Tab') { e.preventDefault(); var fz = [].slice.call(ov.querySelectorAll('input,select,[data-al-undo],[data-al-x],[data-nx-alclr]')).filter(function (x) { return !x.disabled && x.getClientRects().length; }), ix = fz.indexOf(d.activeElement), nx = e.shiftKey ? (ix <= 0 ? fz.length - 1 : ix - 1) : (ix < 0 || ix >= fz.length - 1 ? 0 : ix + 1); (fz[nx] || ov.querySelector('[data-al-x]')).focus(); } }
    ov.addEventListener('click', function (e) {
      if (e.target === ov || e.target.closest('[data-al-x]')) close();
      else if (e.target.closest('[data-al-undo]') && sg) {
        var rs = runUndo(sg); close(); var tt = typeof w.showToast === 'function' ? w.showToast : null;
        if (rs === 'busy') { if (tt) tt(T('فيه فاتورة شغالة دلوقتي: خلّصها أو امسحها الأول وبعدين تراجع.', 'There is an invoice in progress: finish or clear it first, then undo.')); }
        else if (rs === 'ok' && sg.k === 'clear') { if (tt) tt(T('رجعت الفاتورة بأصنافها وطريقة الدفع.', 'The invoice is back with its items and payment.')); }
        else if (rs === 'ok') openLog(); else if (tt) tt(T('تعذر التراجع.', 'Could not undo.'));
      }
    });
    d.addEventListener('keydown', onKey, true);
    try { ov.querySelector('[data-al-x]').focus({ preventScroll: true }); } catch (e) { ov.querySelector('[data-al-x]').focus(); } var bdy = ov.querySelector('.nx-al-body'); if (bdy) bdy.scrollTop = 0; ov.scrollTop = 0;
  }
  function logButton() { // invoices page: one button in the left rail's action group («المزيد» / «رجوع للبيع»)
    var acts = d.querySelector('#novaPageView .nx-rail .nx-acts'); if (!acts || $('nxActLogBtn')) return;
    if (!ownerView()) return;
    var b = d.createElement('button'); b.type = 'button'; b.id = 'nxActLogBtn'; b.className = 'btn btn-secondary nx-act'; b.textContent = T('سجل النشاط', 'Activity log');
    b.addEventListener('click', openLog); acts.insertBefore(b, acts.firstChild);
  }

  /* ---------- approvals + gates (called by app/120) ---------- */
  var asking = Promise.resolve(), pendingQ = [], pendingPrev = [];
  function askQty(line, prev, rerender) {
    var pi = pendingQ.indexOf(line), good = function (v) { return v != null && Number(v) > 0 && Number(v) !== Number(line.qty) ? Number(v) : null; };
    if (pi >= 0) { if (good(prev) != null) pendingPrev[pi] = good(prev); return asking; } // one window per line (Enter + blur both reach updateLineQty; only one of them knows the real previous quantity)
    pendingQ.push(line); pendingPrev.push(good(prev));
    var run = function () {
      return new Promise(function (resolve) {
        if (!needsQtyOk(line)) { var zi = pendingQ.indexOf(line); if (zi >= 0) { pendingQ.splice(zi, 1); pendingPrev.splice(zi, 1); } resolve(true); return; }
        var prevFocus = d.activeElement, ov = d.createElement('div'); ov.id = 'nxQtyAsk'; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true'); ov.setAttribute('aria-labelledby', 'nxQtyT'); ov.dir = en() ? 'ltr' : 'rtl';
        var tot = r2((Number(line.price) || 0) * (Number(line.qty) || 0) - (Number(line.discount) || 0)), nm = String(line.name || '');
        try { if (typeof w.dispName === 'function') nm = w.dispName(nm); } catch (e) {}
        ov.innerHTML = '<form class="nx-qa-card" novalidate><h3 id="nxQtyT">' + T('تأكيد الكمية', 'Confirm the quantity') + '</h3>'
          + '<p class="nx-qa-msg">' + T('الكمية دي أكتر من 100 وحدة للصنف الواحد. اتأكد إنها مقصودة.', 'This is more than 100 units of one item. Make sure it is intended.') + '</p>'
          + '<dl><dt>' + T('الصنف', 'Item') + '</dt><dd dir="auto">' + E(nm) + '</dd><dt>' + T('الكمية', 'Quantity') + '</dt><dd><bdi>' + E(line.qty) + '</bdi></dd><dt>' + T('الإجمالي', 'Total') + '</dt><dd><bdi>' + M(tot) + CUR() + '</bdi></dd></dl>'
          + '<div class="nx-qa-btns"><button type="submit" class="btn btn-primary" data-qa-ok>' + T('تأكيد الكمية', 'Confirm quantity') + '</button><button type="button" class="btn btn-secondary" data-qa-no>' + T('إلغاء', 'Cancel') + '</button></div></form>';
        d.body.appendChild(ov);
        var done = false;
        function fin(ok) {
          if (done) return; done = true; d.removeEventListener('keydown', onKey, true); if (ov.parentNode) ov.parentNode.removeChild(ov); var qi = pendingQ.indexOf(line), pv = qi >= 0 ? pendingPrev[qi] : null; if (qi >= 0) { pendingQ.splice(qi, 1); pendingPrev.splice(qi, 1); }
          if (ok) { line.qtyOk = Number(line.qty); record(['qty', { r: nm + ' ×' + line.qty, a: tot }, Date.now()]); }
          else if (prev != null || pv != null) { line.qty = pv != null ? pv : (Number(line.qtyOk) > 0 ? Number(line.qtyOk) : 1); try { rerender && rerender(); } catch (e) {} }
          try { if (prevFocus && prevFocus.focus) prevFocus.focus(); } catch (e) {}
          resolve(!!ok);
        }
        function onKey(e) {
          if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); fin(false); }
          else if (e.key === 'Tab') { var f = [].slice.call(ov.querySelectorAll('button')), i = f.indexOf(d.activeElement); e.preventDefault(); f[(i + (e.shiftKey ? f.length - 1 : 1)) % f.length].focus(); }
        }
        d.addEventListener('keydown', onKey, true);
        ov.querySelector('form').addEventListener('submit', function (e) { e.preventDefault(); fin(true); });
        ov.querySelector('[data-qa-no]').addEventListener('click', function () { fin(false); });
        ov.querySelector('[data-qa-no]').focus(); // a stray Enter must never confirm a 999
      });
    };
    asking = asking.then(run, run); return asking;
  }
  function needsQtyOk(l) { return Number(l.qty) > 100 && !(Number(l.qtyOk) >= Number(l.qty)); }
  function sameSale(cx) { var st = cx.st, id = st.invoiceKey; return !!id && (w.novaSales.listRO || w.novaSales.list)().some(function (x) { return x.id === id; }); }

  var G = {
    q100: function (line, prev, rerender) { if (needsQtyOk(line)) askQty(line, prev, rerender); },
    /* runs first in the confirm chain: every line over 100 must have been confirmed in the window */
    pre: async function (cx) {
      var SR = w.novaShiftReady && w.novaShiftReady(); // R32: no open shift with a real cashier name = no sale
      if (SR && !SR.ok) { cx.toast(T('افتح الوردية باسمك الأول.', 'Open the shift with your first name.'), 'error'); return false; }
      var L = cx.st.invoiceLines || [];
      for (var i = 0; i < L.length; i++) {
        if (needsQtyOk(L[i]) && !(await askQty(L[i], null, null))) { cx.toast(T('البيع ما اتمّش: الكمية محتاجة تأكيد.', 'Sale not completed: the quantity needs confirming.'), 'error'); return false; }
      }
      return true;
    },
    /* #116 credit limit: over the limit — or a customer with NO limit on record — needs a manager's account + a written reason */
    credit: async function (cx) {
      var st = cx.st, cust = st.attachedCustomer;
      if (!cust || !cust.id || !(st.invoiceLines || []).length) return true;
      var saleId = st.invoiceKey || (st.invoiceKey = w.novaStock.newKey());
      if (sameSale(cx)) return true;
      var tp = cx.tp(cx.fin().grandTotal);
      if (!tp.ok || !(tp.credit > 0)) { st.creditApproval = null; return true; }
      var CL = w.novaCreditLimit;
      if (!CL || typeof CL.check !== 'function') { if (!w.NovaCredit) return true; cx.toast(T('تعذر فحص حد الائتمان. أعد تحميل الصفحة وحاول تاني.', 'Could not check the credit limit. Reload the page and try again.'), 'error'); return false; }
      var r = CL.check(cust.id, tp.credit);
      if (r.ok) { st.creditApproval = null; return true; }
      var sig = saleId + '|' + cust.id + '|' + tp.credit;
      if (st.creditApproval && st.creditApproval.sig === sig) return true;
      var f = function (n) { return M(n) + CUR(); }, msg;
      if (r.noLimit) msg = T('العميل ده بدون حد مكتوب (الحد 0).\nالرصيد الحالي: ' + f(r.balance) + ' — الآجل في الفاتورة دي: ' + f(tp.credit) + ' — الرصيد بعدها: ' + f(r.after) + '.\nالآجل لعميل حده صفر لازم موافقة معتمد غير الكاشير وسبب مكتوب عشان تكمّل.',
        'This customer has the default credit limit of 0.\nCurrent balance: ' + f(r.balance) + ' — this sale on credit: ' + f(tp.credit) + ' — balance after: ' + f(r.after) + '.\nCredit for a customer with a limit of 0 needs an approver other than the cashier and a written reason.');
      else msg = T('العميل هيعدّي حد الائتمان.\nالحد: ' + f(r.limit) + ' — الرصيد الحالي: ' + f(r.balance) + ' — الآجل في الفاتورة دي: ' + f(tp.credit) + ' — الرصيد بعدها: ' + f(r.after) + '.\nلازم موافقة معتمد غير الكاشير وسبب مكتوب عشان تكمّل.',
        'This customer will exceed the credit limit.\nLimit: ' + f(r.limit) + ' — current balance: ' + f(r.balance) + ' — this sale on credit: ' + f(tp.credit) + ' — balance after: ' + f(r.after) + '.\nA manager must approve to continue.');
      var ap = await w.novaSaleApproval.request({ title: r.noLimit ? T('عميل بدون حد مكتوب (الحد 0)', 'No written credit limit (limit 0)') : T('تعدّي حد الائتمان', 'Credit limit exceeded'), message: msg, reason: 'credit-limit', strict: true });
      if (!ap) { cx.toast(r.noLimit ? T('البيع ما اتمّش: العميل بدون حد مكتوب (الحد 0).', 'Sale not completed: the customer has no written limit (limit 0).') : T('البيع ما اتمّش: العميل عدّى حد الائتمان.', 'Sale not completed: credit limit exceeded.'), 'error'); return false; }
      st.creditApproval = { sig: sig, approvedBy: ap.approvedBy, approverId: ap.approverId, unverified: !!ap.unverified, at: ap.at, reason: String(ap.note || '') };
      record(['credit', { r: (cust.name || '') + (r.noLimit ? T(' (بدون حد مكتوب (الحد 0))', ' (no written limit — limit 0)') : ''), a: tp.credit, by: who(), ap: ap.approvedBy, unv: !!ap.unverified, note: String(ap.note || '').slice(0, 120) }, Date.now()]);
      return true;
    },
    /* #100: a manual discount above the limit (default 10 %) needs a manager unless a manager / owner is signed in — also on a device with no accounts (typed approver name, marked unverified) */
    discount: async function (cx) {
      var st = cx.st;
      if (!cx.pol.needsManager() || !(st.invoiceLines || []).length) return true;
      var saleId = st.invoiceKey || (st.invoiceKey = w.novaStock.newKey());
      if (sameSale(cx)) return true;
      var fin = cx.fin(), seg = function (l) { return (Number(l.qty) || 0) * (Number(l.price) || 0); };
      var gross = Math.round(st.invoiceLines.reduce(function (s, l) { return s + seg(l); }, 0) * 100);
      var disc = Math.round((st.invoiceLines.reduce(function (s, l) { return s + (Number(l.discount) || 0); }, 0) + (Number(fin.manualDiscount) || 0) - (Number(w.__nxPtsUsed && w.__nxPtsUsed()) || 0)) * 100); /* R37: the points are capped at 10% on their own; they are not a «manual discount» */
      var limit = cx.pol.discountLimitPct();
      if (gross <= 0 || disc <= 0 || disc * 100 <= gross * limit) { st.discountApproval = null; return true; }
      var sig = saleId + '|' + disc;
      if (st.discountApproval && st.discountApproval.sig === sig) return true;
      var pct = Math.round(disc * 1000 / gross) / 10;
      var ap = await w.novaSaleApproval.request({ title: T('خصم كبير', 'Large discount'), message: T('الخصم ' + pct + '% (' + M(disc / 100) + ' ج.م) والحد ' + limit + '%.\nلازم موافقة مدير عشان تكمّل.', 'The discount is ' + pct + '% (' + M(disc / 100) + ' EGP); the limit is ' + limit + '%.\nA manager must approve to continue.') });
      if (!ap) { cx.toast(T('البيع ما اتمّش: الخصم محتاج موافقة.', 'Sale not completed: the discount needs approval.'), 'error'); return false; }
      st.discountApproval = { sig: sig, approvedBy: ap.approvedBy, approverId: ap.approverId, unverified: !!ap.unverified, at: ap.at, pct: pct };
      record(['disc', { r: T('خصم ', 'Discount ') + pct + '%', a: disc / 100, by: who(), ap: ap.approvedBy, unv: !!ap.unverified }, Date.now()]);
      return true;
    }
  };
  w.__nxG = G;
  w.__nxK = { /* R163 3: the approval countdown only ever runs DOWN — no press, key or open panel adds time; only «جدّد» (extend) or a fresh approval does */ extend: function () { var ok = scRenewAcc(); if (!ok) ok = scRenewOne(curScope()); sched(); return ok; }, renew: function () { return askOwner(LB.products, 0, 'products', true); }, askAct: askAct, askOwner: askOwner, blind: blind, who: who, record: record, mgr: mgrNow, KIND: KIND, scope: curScope, scGet: scGet, scOk: scOk, scLabel: function (sc) { var l = LB[sc]; return l ? l[en() ? 1 : 0] : ''; }, sess: function () { var sc = curScope(), o = mgrNow() ? null : scGet(sc); return { open: !blind(), left: o ? Math.max(0, o.exp - Date.now()) : 0, ap: lastAp || who(), mgr: !!mgrNow(), shAp: o ? o.ap : '', unv: o ? !!o.unv : false, scope: sc || '', scopeLabel: sc && LB[sc] ? LB[sc][en() ? 1 : 0] : '', extra: mgrNow() ? [] : Object.keys(scLoad()).filter(function (k) { return k !== sc && scGet(k); }).map(function (k) { var x = scGet(k); return { scope: k, label: LB[k] ? LB[k][en() ? 1 : 0] : k, left: Math.max(0, x.exp - Date.now()), ap: x.ap, unv: !!x.unv }; }) }; }, hold: function () { /* R201 12: approval kept >= 45 s while the close confirm is open */ var sc = curScope(), o = sc ? scLoad()[sc] : null; if (!o || !(Date.now() < o.exp)) return false; if (o.exp - Date.now() < 45000) { o.exp = Date.now() + 45000; scSave(); sched(); } return true; }, lock: function (sc) { if (sc && LB[sc]) scDropFam(sc); else scDropAll(); sched(); }, snapAp: function () { try { return JSON.parse(JSON.stringify(scLoad())); } catch (e) { return {}; } }, restoreAp: function (o) { /* R205 6: closing ends the approval; Undo restores it */ var L = scLoad(), any = false; Object.keys(o || {}).forEach(function (k) { var x = o[k]; if (x && typeof x === 'object' && Date.now() < Number(x.exp)) { L[k] = x; any = true; } }); if (any) { scSave(); sched(); } return any; } }; // R36 (R64: «قفل» locks every door at once): app/607 uses the same approvals + activity log

  /* ---------- sale record: discount kind / value + the customer's new debt (stamped just before it is saved) ---------- */
  function ledger() { try { return w.NovaCredit && w.NovaCredit.createCreditLedger(localStorage, 'nova.credit'); } catch (e) { return null; } }
  function discOf(s) { // {amt, pct, kind} from a sale record (manual discount + per-line discounts)
    var ld = 0, gross = 0; (s.lines || []).forEach(function (l) { ld += Number(l.discount) || 0; gross += (Number(l.price) || 0) * (Number(l.qty) || 0); });
    var amt = r2(ld + (Number(s.discount) || 0));
    if (!(amt > 0.004)) return null;
    var eff = gross > 0 ? Math.round(amt * 1000 / gross) / 10 : 0;
    return { amt: amt, pct: s.discKind === 'pct' && Number(s.discPct) > 0 ? Number(s.discPct) : eff, kind: s.discKind || '', eff: eff };
  }
  function discText(s) { // plain text (tests / textContent); the % and the numbers sit inside left-to-right isolates so «20%» never reads «%20» in Arabic
    var x = discOf(s); if (!x) return '';
    var p = '\u2066' + (Math.round(x.pct * 10) / 10) + '%\u2069';
    return T('خصم ', 'Discount ') + (x.kind === 'amt' ? '' : p + ' · ') + '\u2066' + M(x.amt) + '\u2069' + CUR();
  }
  function enrich(rec) {
    var pi = $('inputPercentDiscount'), fi = $('inputFixedDiscount'), pc = parseFloat(pi && pi.value) || 0, fx = parseFloat(fi && fi.value) || 0;
    if (pc > 0 || fx > 0) { rec.discKind = pc > 0 && fx > 0 ? 'mix' : pc > 0 ? 'pct' : 'amt'; if (pc > 0) rec.discPct = pc; }
    if (!rec.cashier) { var n = who(); if (n) rec.cashier = n; }
    if (rec.credit > 0 && rec.customerId != null) { var l = ledger(); if (l) { try { rec.debtAfter = r2(Number(l.balance(String(rec.customerId))) + Number(rec.credit)); } catch (e) {} } }
  }
  function wrapCore() {
    var S = w.novaSales, R = w.novaReceipt, done = true;
    if (S && !S.__nx31) {
      S.__nx31 = 1;
      var add = S.add; S.add = function (rec) { try { enrich(rec); } catch (e) {} return add.apply(this, arguments); };
      var ar = S.addReturn; S.addReturn = function (sale, q, reason, extra) {
        var res = ar.apply(this, arguments);
        try { if (res && res.ok && res.ret) { record([extra && extra.kind === 'cancel' ? 'cancel' : 'return', { r: res.ret.number || sale.number, a: res.ret.amount, by: extra && extra.by, note: reason, ap: extra && extra.approvedBy, unv: !!(extra && extra.unverifiedApproval) }, Date.now()]); if (!(extra && extra.kind === 'cancel')) slotSet({ k: 'return', id: res.ret.id, ref: res.ret.number || sale.number, a: res.ret.amount }); } } catch (e) {}
        return res;
      };
      var rr = S.removeReturn; if (typeof rr === 'function') S.removeReturn = function (id) { // R32: an undo leaves its own opposite line in the log (the original stays)
        var g = null; try { g = (S.returns() || []).filter(function (x) { return x.id === id; })[0]; } catch (e) {}
        var res = rr.apply(this, arguments);
        try { if (res && g) { record(['undo', { r: T('تراجع عن مرتجع ', 'Return undone ') + (g.number || ''), a: g.amount, by: who() }, Date.now()]); var sr = slotGet(); if (sr && sr.k === 'return' && sr.id === id) slotClear(); } } catch (e) {}
        return res;
      };
    } else if (!S) done = false;
    if (R && !R.__nx31) {
      R.__nx31 = 1;
      var ep = R.exportPdf; if (typeof ep === 'function') R.exportPdf = function (sale, opts) { // R35: a PDF of a receipt is a copy: marked «نسخة» and logged like a re-print
        var cur = R.current && R.current(), s0 = sale || (cur && cur.sale), o = Object.assign({}, opts), res;
        if (o.copy === undefined) { o.copy = true; if (!o.copyNo) o.copyNo = (cur && cur.copyNo) || 1; }
        res = ep.call(this, s0, o);
        try { if (s0) record(['reprint', { r: s0.number + ' (PDF)', a: s0.total, by: who() }, Date.now()]); } catch (e) {}
        return res;
      };
      var ro = R.reopenSale; R.reopenSale = function (s, o) {
        // a re-opened receipt is always a copy: the core only marks it when it was already printed, so open it as a copy ourselves
        var s0 = typeof s === 'object' && s ? s : (w.novaSales.list().filter(function (x) { return x.id === s || x.number === s; })[0]), res;
        if (s0 && typeof R.open === 'function') { var op = R.open(s0, { copy: true, fromCheckout: false }); res = Object.assign({ ok: true }, op); }
        else res = ro.call(this, s, Object.assign({}, o, { copy: true }));
        try { if (res && res.ok && res.sale) record(['reprint', { r: res.sale.number, a: res.sale.total }, Date.now()]); } catch (e) {}
        return res;
      };
    } else if (!R) done = false;
    return done;
  }

  /* ---------- 3. stock + expiry on the search rows ---------- */
  function dmy(iso) { var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(iso || '')); return m ? m[3] + '/' + m[2] + '/' + m[1] : ''; }
  function prodOf(barcode) { var D = w.NOVA_DEMO, P = D && D.products; if (!P) return null; for (var i = 0; i < P.length; i++) if (String(P[i].barcode) === String(barcode)) return P[i]; return null; }
  function stockInfo(p) {
    var S = w.novaStock, k = S && S.keyOf ? S.keyOf(p) : null;
    try {
      if (k && S.hasLots(k)) {
        var all = S.lots(k).filter(function (l) { return l.onHand > 0; }), ok = all.filter(function (l) { return !l.recalled && !l.expired; });
        var sum = function (a) { return a.reduce(function (s, l) { return s + l.onHand; }, 0); };
        var dated = ok.filter(function (l) { return !l.unknownExpiry; }).sort(function (a, b) { return String(a.expiry) < String(b.expiry) ? -1 : 1; });
        return { known: true, avail: sum(ok), expired: sum(all.filter(function (l) { return l.expired; })), recalled: sum(all.filter(function (l) { return l.recalled; })), exp: dated[0] ? dated[0].expiry : '', near: !!(dated[0] && dated[0].nearExpiry), days: dated[0] ? dated[0].daysLeft : null };
      }
      var v = typeof w.novaStockNow === 'function' ? w.novaStockNow(p) : p.stock;
      if (v !== null && v !== undefined && v !== '' && isFinite(Number(v))) return { known: true, avail: Number(v), expired: 0, recalled: 0, exp: '', near: false, days: null };
    } catch (e) {}
    return { known: false };
  }
  function decRows() {
    var box = $('suggestionsBox'); if (!box) return;
    [].forEach.call(box.querySelectorAll('.suggestion-item'), function (it) {
      var meta = it.querySelector('.sugg-meta'), pr = meta && meta.querySelector('.sugg-price'); if (!pr) return; // product rows only
      var tag = it.querySelector('.sugg-tag'), p = tag ? prodOf(tag.textContent.trim()) : null; if (!p) return;
      [].forEach.call(meta.querySelectorAll('.sugg-stock,.sugg-exp'), function (x) { x.style.setProperty('display', 'none', 'important'); }); // this file draws the stock + expiry
      var inf = stockInfo(p), sig = JSON.stringify(inf) + '|' + (en() ? 'e' : 'a'), cur = meta.querySelector('.nx-stk');
      if (cur && cur.getAttribute('data-sig') === sig) return;
      if (cur) cur.remove();
      it.classList.remove('nx-blocked'); if (!it.classList.contains('nx-gone')) it.removeAttribute('aria-disabled');
      if (!inf.known) return; // unknown stock: one calm line above the list (app/605), nothing on the row
      var st = 'ok', html = '';
      var blocked = inf.avail <= 0 && (inf.expired > 0 || inf.recalled > 0);
      if (blocked) { st = 'blocked'; html = '<b class="nx-stk-n">' + (inf.recalled > 0 && !inf.expired ? T('تشغيلة مسحوبة', 'Recalled') : T('منتهي الصلاحية', 'Expired')) + '</b><small>' + T('مش هيتباع', 'cannot be sold') + '</small>'; }
      else {
        html = '<b class="nx-stk-n">' + T('متوفر ', 'Available ') + E(String(Math.round(inf.avail * 100) / 100)) + '</b>';
        if (inf.exp) { st = inf.near ? 'near' : 'ok'; html += '<small class="nx-stk-e">' + (inf.near ? T('قرب الانتهاء · ', 'Near expiry · ') : T('صلاحية ', 'Exp ')) + '<bdi>' + dmy(inf.exp) + '</bdi>' + (inf.near && inf.days != null ? ' (' + inf.days + T(' يوم)', ' d)') : '') + '</small>'; }
        if (inf.expired > 0) html += '<small class="nx-stk-x">' + T('+ ' + inf.expired + ' منتهي (مش هيتباع)', '+ ' + inf.expired + ' expired (not sold)') + '</small>';
        if (inf.avail <= 0) st = 'zero';
      }
      var sp = d.createElement('span'); sp.className = 'nx-stk'; sp.setAttribute('data-s', st); sp.setAttribute('data-sig', sig); sp.innerHTML = html;
      pr.parentNode.insertBefore(sp, pr.nextSibling);
      if (blocked) { it.classList.add('nx-blocked'); it.setAttribute('aria-disabled', 'true'); }
    });
  }

  /* ---------- 4. credit limit beside the debt (customer card in the header + the customer picker) ---------- */
  function creditInfo(id) {
    var l = ledger(); if (!l || id == null) return null; var bal = 0, lim = null;
    try { bal = Number(l.balance(String(id))) || 0; } catch (e) {} try { lim = l.limitOf(String(id)); } catch (e) {}
    return { bal: bal > 0.004 ? bal : 0, lim: lim == null || !isFinite(Number(lim)) ? null : Number(lim) };
  }
  function creditText(ci) {
    if (!ci) return '';
    var f = function (n) { return M(n); };
    if (ci.lim == null || Number(ci.lim) === 0) return (ci.bal ? T('عليه ' + f(ci.bal) + ' · ', 'Owes ' + f(ci.bal) + ' · ') : '') + T('بدون حد مكتوب (الحد 0)', 'no written limit (limit 0)');
    return ci.bal ? T('عليه ' + f(ci.bal) + ' من حد ' + f(ci.lim).replace(/\.00$/, '') + CUR(), 'Owes ' + f(ci.bal) + ' of ' + f(ci.lim).replace(/\.00$/, '') + ' limit') : T('حد الائتمان ' + f(ci.lim).replace(/\.00$/, '') + CUR(), 'Credit limit ' + f(ci.lim).replace(/\.00$/, ''));
  }
  function decCustomer() {
    var c = w.novaAttachedCustomer, host = d.querySelector('#nxCustLine [data-ncc="badges"]'); if (!c || !host) return;
    var ci = creditInfo(c.id), tx = creditText(ci); if (!tx) return;
    var b = host.querySelector('.ncc-debt'); if (!b) { b = d.createElement('span'); b.className = 'ncc-b ncc-debt'; host.appendChild(b); }
    b.setAttribute('data-nx', '1'); b.classList.toggle('nx-over', !!(ci && ci.lim != null && ci.bal > ci.lim + 0.005)); b.classList.toggle('nx-nolim', ci.lim == null);
    if (b.textContent !== tx) b.textContent = tx;
  }
  function decPicker() {
    [].forEach.call(d.querySelectorAll('#uxCustPickList .ux-cpick-row[data-cid]'), function (r) {
      var ci = creditInfo(r.getAttribute('data-cid')), tx = creditText(ci), c = r.querySelector('.ux-cpick-d');
      if (!c) { c = d.createElement('span'); c.className = 'ux-cpick-d'; r.appendChild(c); }
      c.classList.toggle('nx-nolim', !!ci && ci.lim == null);
      if (c.textContent !== tx) c.textContent = tx;
    });
  }

  /* ---------- 7. the cashier's name in the header ---------- */
  function cashierName() {
    try { var me = w.novaAuth && w.novaAuth.current && w.novaAuth.current(); if (me && me.name) return String(me.name); } catch (e) {}
    var s = J('nova-rx-shift-v1', {}) || {}; return s.openedAt ? String(s.cashier || '') : '';
  }
  function decHeader() {
    var cl = $('nxCustLine'); if (!cl) return;
    var SR = w.novaShiftReady && w.novaShiftReady(), n = cashierName(), bad = !!(SR && !SR.ok);
    var tx = bad ? T('افتح الوردية باسمك الأول', 'Open the shift with your first name') : n ? T('الكاشير: ', 'Cashier: ') + n : T('افتح الوردية باسمك الأول', 'Open the shift with your first name');
    var c = $('nxCashier'); if (!c) { c = d.createElement('span'); c.id = 'nxCashier'; c.setAttribute('role', 'status'); cl.appendChild(c); }
    c.classList.toggle('nx-none', bad || !n); if (c.textContent !== tx) c.textContent = tx;
    if (bad && SR.open && c.title !== SR.name) c.title = SR.name;
  }

  /* ---------- 1 / 5 / 7. invoice list rows ---------- */
  function decInvoices() {
    var S = w.novaSales; if (!S || !S.findSale) return;
    [].forEach.call(d.querySelectorAll('#novaPageView .nova-invoice-row'), function (tr) {
      if (tr.__nx31) return; var b = tr.querySelector('[data-invoice-details]'); if (!b) return;
      var s = S.findSale(b.getAttribute('data-invoice-details')) || S.findSale((b.textContent || '').trim()); if (!s) return; tr.__nx31 = 1;
      var vt = tr.querySelector('td[data-label="القيمة"]'), dt = tr.querySelector('td[data-label="التاريخ"]'), ct = tr.querySelector('td[data-label="العميل"]');
      var dx = discText(s); if (vt && dx) { var sp = d.createElement('small'); sp.className = 'nx-dbadge'; sp.textContent = dx; vt.appendChild(sp); }
      if (dt) { var cs = d.createElement('small'); cs.className = 'nx-cashier'; cs.textContent = T('الكاشير: ', 'Cashier: ') + (s.cashier || '—'); dt.appendChild(cs); }
      if (ct && s.debtAfter != null && s.credit > 0) { var db = d.createElement('small'); db.className = 'nx-dbadge nx-debt'; db.textContent = T('دين العميل بعدها: ', 'Debt after: ') + M(s.debtAfter) + CUR(); ct.appendChild(db); }
    });
  }

  /* ---------- success card + receipt ---------- */
  function wrapDone() {
    var o = w.novaSaleDone; if (typeof o !== 'function' || o.__nx31) return typeof o === 'function';
    var f = function (s) {
      o.apply(this, arguments);
      try {
        var c = $('novaSaleDone'); if (!c || !s) return; var t = c.querySelector('.nsd-text'); if (!t) return;
        var old = t.querySelector('.nsd-x'); if (old) old.remove();
        var lines = [], dx = discText(s); if (dx) lines.push('<span class="nsd-disc">' + E(dx) + '</span>');
        if (s.credit > 0 && s.debtAfter != null) lines.push('<span class="nsd-debt">' + T('دين العميل دلوقتي: ', 'Customer debt now: ') + '<b>' + M(s.debtAfter) + CUR() + '</b></span>');
        if (s.cashier) lines.push('<span class="nsd-by">' + T('الكاشير: ', 'Cashier: ') + E(s.cashier) + '</span>');
        if (lines.length) { var x = d.createElement('span'); x.className = 'nsd-x'; x.innerHTML = lines.join(''); t.appendChild(x); }
      } catch (e) {}
    };
    f.__nx31 = 1; w.novaSaleDone = f; return true;
  }
  function decReceipt() {
    var doc = d.querySelector('#receiptSlipContent .nova-receipt-doc'); if (!doc || doc.__nx31) return; doc.__nx31 = 1;
    var rb0 = $('nxRcptRet'); if (rb0) rb0.remove();
    var s = w.novaSales && w.novaSales.findSale ? w.novaSales.findSale(doc.getAttribute('data-receipt-number')) : null; if (!s) return;
    var ft = d.querySelector('#receiptModal .modal-footer'); // R34: a re-opened receipt offers the limited return on that invoice
    if (ft && doc.getAttribute('data-is-copy') === 'true' && s.source !== 'DEMO') { var rb = d.createElement('button'); rb.type = 'button'; rb.id = 'nxRcptRet'; rb.className = 'btn btn-secondary'; rb.textContent = T('مرتجع على الفاتورة دي', 'Return on this invoice'); rb.onclick = function () { var c = $('btnCloseReceipt'); if (c) c.click(); openRet(s.number); }; ft.insertBefore(rb, ft.firstChild); }
    var rows = [].slice.call(doc.querySelectorAll('div')), isCopy = doc.getAttribute('data-is-copy') === 'true';
    var rowOf = function (re) { return rows.filter(function (r) { var st = r.querySelector('strong,span'); return st && re.test(st.textContent || '') && r.children.length <= 2; })[0]; };
    var dateRow = rowOf(/^\s*التاريخ/);
    if (dateRow && s.cashier) { var cr = d.createElement('div'); cr.className = 'nx-rc-by'; cr.innerHTML = '<strong>' + T('الكاشير:', 'Cashier:') + '</strong> ' + E(s.cashier); dateRow.parentNode.insertBefore(cr, dateRow.nextSibling); }
    var dx = discOf(s), dr = rowOf(/^\s*الخصم/);
    if (dx && dr) { var lb = dr.querySelector('span'); if (lb) lb.textContent = T('الخصم ', 'Discount ') + (s.discKind === 'amt' ? '' : '(' + (Math.round(dx.pct * 10) / 10) + '%)') + ':'; }
    var apr = function (lab, a) { return '<strong>' + lab + '</strong> ' + E(a.approvedBy || '—') + (a.unverified ? T(' (غير متحقق منه)', ' (not verified)') : ''); };
    if (dx && s.discountApproval && s.discountApproval.approvedBy && dr) { var ar1 = d.createElement('div'); ar1.className = 'nx-rc-ap'; ar1.innerHTML = apr(T('خصم كبير — اعتمده:', 'Large discount — approved by:'), s.discountApproval); dr.parentNode.insertBefore(ar1, dr.nextSibling); }
    if (s.creditApproval && s.creditApproval.approvedBy) { var ar2 = d.createElement('div'); ar2.className = 'nx-rc-ap'; ar2.innerHTML = apr(T('تجاوز حد الأجل — اعتمده:', 'Credit limit override — approved by:'), s.creditApproval); (dr || dateRow || doc.firstChild).parentNode.insertBefore(ar2, (dr || dateRow || doc.firstChild).nextSibling); }
    var chRow = rowOf(/^\s*الباقي/);
    if (s.credit > 0 && s.debtAfter != null && chRow) { var dd = d.createElement('div'); dd.className = 'nx-rc-debt'; dd.style.cssText = 'display:flex;justify-content:space-between;font-weight:700'; dd.innerHTML = '<span>' + (isCopy ? T('دين العميل وقت الفاتورة:', 'Customer debt at the time:') : T('دين العميل دلوقتي:', 'Customer debt now:')) + '</span><span dir="rtl">' + M(s.debtAfter) + CUR() + '</span>'; chRow.parentNode.insertBefore(dd, chRow.nextSibling); }
    var bn = doc.querySelector('.nova-receipt-copy'); if (bn) bn.textContent = T('نسخة معاد طباعتها — COPY', 'Re-printed copy — COPY') + (/#\s*\d+/.test(bn.textContent) ? ' ' + /#\s*\d+/.exec(bn.textContent)[0] : '');
  }

  /* ---------- R32 2. totals, expected cash and accounts are for the owner / manager ---------- */
  var gating = 0, gatingT = 0;
  /* R135 (owner Nova 1): every approval window says out loud that the approval, and any export or backup made under it, is written to the activity log */
  function reqLog(scope, o) { if (!FAM[scope] && scope !== 'drv' && w.novaSaleApproval) o.message = String(o.message || '') + '\n' + T('الاعتماد وأي تصدير أو نسخة احتياطية بعده بيتسجلوا في سجل النشاط باسم المعتمد (غير متحقق منه) والمنفذ والوقت. الإلغاء أو الرفض ما بيتسجلش.', 'The approval, and any export or backup made under it, is written to the activity log with the approver (unverified), the executor and the time. A cancel or a refusal is never logged.'); return w.novaSaleApproval.request(o); }
  var pendScope = null; /* R211 3: leaving the screen an approval was asked for closes that approval window (no window left hanging over the next screen) */
  try { new MutationObserver(function () { var o = d.getElementById('novaSaleApproval'); if (pendScope && o && curScope() !== pendScope) { var cb = o.querySelector('[data-sa-cancel]'); if (cb) cb.click(); pendScope = null; } }).observe(d.body, { attributes: true, attributeFilter: ['data-active-page', 'data-nova-view'] }); } catch (e) {}
  function askOwner(what, entry, scope, force) { // what = [ar, en]; resolves true when an owner / manager (or someone typed as one on a device without accounts) approved THIS scope
    scope = scope || scopeOfLb(what) || 'shift';
    if (shiftLocked(scope)) { shiftLockMsg(); return Promise.resolve(false); } /* R92: no approval is even asked while the shift is closed */
    if (!force && !blind(scope)) return Promise.resolve(true);
    if (!w.novaSaleApproval) return Promise.resolve(false);
    pendScope = scope; /* R211 3 */
    return reqLog(scope, { title: scope === 'drv' ? T('اعتماد صاحب / مدير — العهدة والتحصيل', 'Owner / manager approval — custody and collection') : T('اعتماد صاحب / مدير — ', 'Owner / manager approval — ') + T(what[0], what[1]), message: FAM[scope] ? T('اعتماد الطلبات بالاسم: بيفتح الطلبيات والاستلام بس لمدة 10 دقايق، وبيتقفل بزر «قفل» أو بتحديث الصفحة أو بانتهاء المدة (ولو الوردية اتقفلت). المخزون وسعر الشراء والهامش والحسابات بيحتاجوا اعتماد منفصل.\nالمعتمد لازم يكون شخص غير الكاشير الحالي.', 'The orders approval (by name) opens purchases and receiving only, for 10 minutes: it ends on «Lock», on a page reload, when the time runs out (or the shift closes). Stock, purchase price, margin and accounts need their own approval.\nThe approver must be someone other than the current cashier.') : ACC[scope] ? T('اعتماد الحسابات بالاسم: اعتماد واحد بيفتح الحسابات بكل أقسامها (الملخص، العملاء والمديونيات، المصروفات، الموردين) 10 دقايق من غير ما يتطلب تاني عند التنقل بينها، وبيتقفل بزر «قفل» أو بانتهاء المدة.\nالمعتمد لازم يكون شخص غير الكاشير الحالي.', 'One accounts approval (by name) opens every accounts section — summary, customers & debts, expenses, suppliers — for 10 minutes with no second request when you move between them; it ends on «Lock» or when the time runs out.\nThe approver must be someone other than the current cashier.') : STK[scope] ? T('اعتماد المخزون (وسعر الشراء والهامش والأدوات) بالاسم: اعتماد منفصل عن الطلبات، مدته 10 دقايق، بيتقفل بقفل الوردية أو بزر «قفل» أو بانتهاء المدة، وبيتطلب تاني بعد تحديث الصفحة. اعتماد الطلبات ما بيفتحهوش.\nالمعتمد لازم يكون شخص غير الكاشير الحالي.', 'The stock approval (stock, purchase price, margin, tools) is separate from orders: 10 minutes, ends on shift close, on «Lock» or when the time runs out, and is asked again after a reload. The orders approval does not open it.\nThe approver must be someone other than the current cashier.') : (scope === 'drv' ? T('يفتح التوصيل 10 دقايق — المعتمد غير الكاشير.', 'Opens delivery for 10 minutes — approver is not the cashier.') : T('للمالك أو المدير بس — بيفتح هذا الباب لوحده 10 دقايق (مش أي باب تاني)، وبيتقفل بزر «قفل» أو بتحديث الصفحة' + (scope === 'shift' ? ' أو بتقفيل الوردية' : '') + '.\nالمعتمد لازم يكون شخص غير الكاشير الحالي.', 'For the owner / manager only — this approval opens this door alone for 10 minutes (no other door); it ends on «Lock» or a page reload' + (scope === 'shift' ? ' or the shift closing' : '') + '.\nThe approver must be someone other than the current cashier.')), reason: 'owner-view' }).then(function (ap) {
      pendScope = null; if (!ap) return false;
      lastAp = ap.approvedBy; var cs0 = curScope(); scSet(scope, ap.approvedBy, ap.unverified, entry || !cs0 ? scope : cs0); try { w.dispatchEvent(new CustomEvent('nx-scope-approved', { detail: { scope: scope } })); } catch (e9) {} /* R220 4: 615 learns that the shift / accounts details were unlocked */ var fm0 = famOf(scope); if (fm0) { var o0 = scLoad()[scope]; Object.keys(fm0).forEach(function (f) { if (f !== scope && (force || scLoad()[f])) scLoad()[f] = Object.assign({}, o0); }); scSave(); } /* the family keeps one expiry */
      record(['open', { r: T(what[0], what[1]), by: who(), ap: ap.approvedBy, unv: !!ap.unverified, note: T('نطاق: ', 'scope: ') + scope + T(' · المدة: ', ' · duration: ') + durLabel(scope) }, Date.now()]);
      sched(); return true;
    });
  }
  /* R33: every owner-only screen (accounts, staff sales, invoices list, stock, purchases / receiving, tools) sits behind the same approval.
     A click on its door is caught BEFORE the app opens it (nothing is drawn); any other way in (reload on that page, a shortcut) is sent back to the sale screen at once and asked. */
  var LB = { reports: ['الحسابات', 'Accounts'], products: ['المخزون', 'Stock'], receiving: ['استلام الطلبيات', 'Receiving'], tools: ['الأدوات', 'Tools'], invoices: ['قائمة الفواتير', 'Invoices list'], staff: ['الحضور ومبيعات الموظفين', 'Staff sales'], purch: ['الطلبيات', 'Purchases'], settings: ['الإعدادات', 'Settings'], customers: ['العملاء والمديونيات', 'Customers & debts'], backup: ['النسخة الاحتياطية / التصدير', 'Backup / export'], inbox: ['واتساب (الربط والإعدادات والمحادثات)', 'WhatsApp (link, settings, chats)'], drv: ['التوصيل: العهدة والتحصيل وإدارة الطيارين (10 دقايق)', 'Delivery: custody, collection and drivers (10 minutes)'], shift: ['تفاصيل الوردية', 'Shift details'] };
  function scopeOfLb(lb) { for (var k in LB) if (LB[k] === lb) return k; return null; }
  function labelOf(pg, nv) { if (pg === 'reports') return nv === 'shift' ? null : (/Staff/i.test(nv) ? LB.staff : LB.reports); return LB[pg] && pg !== 'staff' && pg !== 'purch' ? LB[pg] : null; }
  function purchOpen() { try { return !!(w.novaPurShell && w.novaPurShell.isOpen && w.novaPurShell.isOpen()); } catch (e) { return false; } }
  var byp = 0;
  w.addEventListener('click', function (e) {
    if (byp) return;
    if (gating && Date.now() - gatingT > 1500 && !d.getElementById('novaSaleApproval')) gating = 0; /* R65: a gate whose dialog is gone never leaves the doors dead */
    var th = e.target && e.target.closest && e.target.closest('[data-held-delete],[data-rail-delete]'); if (th) { if (!blind()) return; e.preventDefault(); e.stopImmediatePropagation(); heldAsk(th); return; }
    var t = e.target && e.target.closest && e.target.closest('[data-page],[data-tool-go],[data-shift-back],#nxInvBtn,#novaPurchasesNav,#nxAbBackup,#nxAbExport,#novaWaBtn,#novaInboxTab,#novaWaNavTab,[data-inv-tool],.inv-go-receive,.nx-rep-link'); if (!t || t.getAttribute('aria-disabled') === 'true') return;
    var isRep = t.classList.contains('nx-rep-link'); if (isRep && !/العملاء|Customers/.test(t.textContent)) return; /* R64: the «العملاء والمديونيات» entry of the accounts page was a dead button: it opens its own door now */
    var lb = isRep ? LB.customers : t.hasAttribute('data-inv-tool') ? LB.tools : t.classList.contains('inv-go-receive') ? LB.receiving : /^(novaWaBtn|novaInboxTab|novaWaNavTab)$/.test(t.id) ? LB.inbox : /^nxAb/.test(t.id) ? LB.backup : t.id === 'novaPurchasesNav' ? LB.purch : t.id === 'nxInvBtn' ? LB.invoices : t.hasAttribute('data-shift-back') ? LB.reports : t.hasAttribute('data-tool-go') ? (/Staff/i.test(t.getAttribute('data-tool-go')) ? LB.staff : LB.tools) : (t.getAttribute('data-page') === 'shift' ? null : labelOf(t.getAttribute('data-page'), ''));
    if (isRep) { e.preventDefault(); e.stopImmediatePropagation(); var goC = function () { if (w.novaSwitchPage) w.novaSwitchPage('customers'); }; if (!blind('customers')) { goC(); return; } if (gating) return; gating = 1; gatingT = Date.now(); askOwner(lb, 1).then(function (ok) { gating = 0; if (ok) goC(); else if (curScope() && curScope() !== 'shift' && blind()) toSale(); /* R209 8: a refused door pressed FROM the shift screen leaves you on the shift screen (it works blind) */ }); return; }
    if (!lb || lb === LB.settings || !blind(scopeOfLb(lb) || 'shift')) return; /* R229: the Settings door opens freely — only its non-device sections are locked (470) */ /* R63: the door asks for ITS OWN scope, whichever page you stand on */
    e.preventDefault(); e.stopImmediatePropagation();
    if (gating) return; gating = 1; gatingT = Date.now();
    var hit = e.target && e.target.closest && e.target.closest('button,a[href],[role=button]'); /* R208 2: replay the press on the real button */
    askOwner(lb, 1).then(function (ok) { gating = 0; if (ok) { byp = 1; try { (hit && hit !== t && t.contains(hit) ? hit : t).click(); } finally { byp = 0; } } else if (curScope() && curScope() !== 'shift' && blind()) toSale(); /* R209 8: a refused door pressed FROM the shift screen leaves you on the shift screen (it works blind) */ /* R96: the page you stand on is itself locked — straight to the sale screen, no second gate */ });
  }, true);
  function toSale() { /* R96 (Nova): a REFUSED gate always lands on the sale screen, in one press — closing the Orders shell used to uncover the stock page underneath, which asked a second gate */
    try { if (purchOpen()) w.novaPurShell.close(); } catch (e) { /* kept */ }
    try { d.documentElement.classList.remove('nx-gating'); } catch (e) { /* kept */ }
    if (w.novaSwitchPage && (d.body.dataset.activePage || 'sale') !== 'sale') w.novaSwitchPage('sale');
  }
  function gatePage() {
    if (w.novaPurShell && !w.novaPurShell.__nx33) { w.novaPurShell.__nx33 = 1; var po = w.novaPurShell.open; w.novaPurShell.open = function (h) { var me = this, a = arguments; if (!blind('purch') || (/^#receive/.test(String(a[0] || '')) && !blind('receiving'))) return po.apply(me, a); askOwner(LB.purch).then(function (ok) { if (ok) po.apply(me, a); else if (curScope() && curScope() !== 'shift' && blind()) toSale(); /* R209 8: a refused door pressed FROM the shift screen leaves you on the shift screen (it works blind) */ }); }; }
    var b = d.body && d.body.dataset || {}, pg = b.activePage || 'sale', nv = b.novaView || '';
    var cs = curScope(); if (lastScope !== cs) lastScope = cs; /* R65: a door's approval lives its full 10 minutes across moves between doors (every door still needs its own approval); a manual «قفل» and a reload drop all, the end of a door's time locks that door */
    var bl = blind(); d.documentElement.classList.toggle('nx-blind', bl);
    var lb = purchOpen() ? LB.purch : labelOf(pg, nv);
    if (lb === LB.settings) lb = null; /* R229 (Nova): «الطابعات والأجهزة» works for the cashier without approval; the other sections lock themselves inside Settings (470) */
    d.documentElement.classList.toggle('nx-locked', !!(lb && bl)); /* R90: a gated page shows NOTHING (no names, quantities, prices, totals) until it is approved */
    if (lb && bl && !gating && openDlg()) { /* R68: the approval ended while a dialog of this page is open: the renewal is asked above the dialog and the person stays exactly where they were (no jump to the sale screen); only a refusal leaves */
      gating = 1; gatingT = Date.now();
      askOwner(lb, 1).then(function (ok) { gating = 0; if (!ok) { toSale(); } sched(); });
      return;
    }
    if (lb && bl && !gating) { // not opened by a click we could catch (reload on the page, shortcut): back to the sale screen now, then ask
      gating = 1; gatingT = Date.now(); d.documentElement.classList.add('nx-gating'); /* R70 (Nova): the renewal is asked IN PLACE — the page, its search and its open state stay; only a refusal leaves for the sale screen */
      askOwner(lb, 1).then(function (ok) { gating = 0; d.documentElement.classList.remove('nx-gating'); if (!ok) { toSale(); } sched(); });
    }
    // the shift page: totals are hidden by CSS; one line in their place offers the approval
    var body = $('novaShiftOpenBody'), su = $('nxShiftUnlock');
    if (body && bl && !su) {
      su = d.createElement('div'); su.id = 'nxShiftUnlock'; su.className = 'nx-su';
      su.innerHTML = '<span>' + T('تفاصيل الوردية مخفية عن الكاشير: بتظهر لصاحب/مدير بعد الاعتماد.', 'Shift details are hidden from the cashier: the owner / manager sees them after approving.') + '</span><button type="button" class="btn btn-secondary">' + T('اعتماد صاحب / مدير', 'Owner / manager approval') + '</button>';
      su.querySelector('button').addEventListener('click', function () { askOwner(LB.shift, 0, 'shift'); });
      var lb = body.querySelector('label[for="novaShiftCount"]'); body.insertBefore(su, lb || null);
    } else if (su && !bl) su.remove();
    var no = w.__novaShiftNoteOk; // blind close: the cashier is not told the difference, so a «difference note required» block would leak it
    if (bl && typeof no === 'function' && !no.__nx32) { var f = function () { return true; }; f.__nx32 = 1; f.__o = no; w.__novaShiftNoteOk = f; }
    else if (!bl && typeof no === 'function' && no.__nx32) w.__novaShiftNoteOk = no.__o;
    var sm = $('novaShiftSummary'); // after a blind close the summary shows the count, never expected / difference
    if (sm && bl) {
      [].forEach.call(sm.children, function (r) { var s1 = r.querySelector && r.querySelector('span'); if (s1 && /المتوقع|الفرق|التقفيل السابق|Expected|Difference|Previous/.test(s1.textContent)) r.classList.add('nx-blindhide'); });
      if (!sm.querySelector('.nx-sm-note')) { var nt = d.createElement('div'); nt.className = 'nx-sm-note'; nt.textContent = T('التفاصيل بتظهر لصاحب أو مدير بعد الاعتماد.', 'The details are shown to the owner / manager after approval.'); sm.insertBefore(nt, sm.children[1] || null); }
    } else if (sm) [].forEach.call(sm.querySelectorAll('.nx-blindhide'), function (r) { r.classList.remove('nx-blindhide'); });
  }

  /* ---------- R34 3. limited return for the cashier: by invoice number, written reason, same payment method, no list and no totals ---------- */
  var MN = { cash: ['نقدًا', 'cash'], card: ['كارت', 'card'], credit: ['خصم من الآجل', 'credit'], wallet: ['محفظة', 'wallet'], instapay: ['إنستاباي', 'InstaPay'], fawry: ['فوري', 'Fawry'], mixed: ['مختلط', 'mixed'] };
  function mn(m) { var x = MN[m] || [m || '', m || '']; return x[en() ? 1 : 0]; }
  function payOf(s) { var ts = Array.isArray(s.tenders) ? s.tenders.filter(function (t) { return t && t.method; }) : []; return ts.length ? ts.map(function (t) { return mn(t.method) + ' ' + M(t.amount); }).join(' + ') : mn(s.payment || 'cash'); }
  function digs(x) { return String(x || '').replace(/\D/g, '').replace(/^0+/, ''); }
  function findInv(q) {
    var S = w.novaSales; q = String(q || '').trim(); if (!S || !q) return null;
    var s = null; try { s = S.findSale(q); } catch (e) {}
    if (!s) { var dg = digs(q), L = S.list() || []; if (dg) for (var i = 0; i < L.length; i++) if (digs(L[i].number) === dg) { s = L[i]; break; } }
    return s && s.source !== 'DEMO' ? s : null;
  }
  function lastNum() { try { var L = (w.novaSales.list() || []).filter(function (x) { return x.source !== 'DEMO'; }), b = null; L.forEach(function (x) { if (!b || String(x.at || x.createdAt || '') >= String(b.at || b.createdAt || '')) b = x; }); return b ? b.number : ''; } catch (e) { return ''; } }
  function retToast(ret) {
    var S = w.novaSales, old = $('novaRetToast'); if (old) old.remove();
    var h = d.createElement('div'); h.id = 'novaRetToast'; h.className = 'nx-rt'; h.setAttribute('role', 'status'); h.setAttribute('aria-live', 'polite'); h.dir = en() ? 'ltr' : 'rtl';
    var ts = Array.isArray(ret.tenders) ? ret.tenders : [], how = ts.length ? ts.map(function (t) { return mn(t.method) + ' ' + M(t.amount); }).join(' + ') : '';
    var tx = d.createElement('span'); tx.textContent = T('تم تسجيل مرتجع بقيمة ', 'Return recorded: ') + M(ret.amount) + CUR() + (how ? ' — ' + how : ''); h.appendChild(tx);
    var tm, kill = function () { clearTimeout(tm); if (h.parentNode) h.parentNode.removeChild(h); };
    var u = d.createElement('button'); u.type = 'button'; u.className = 'btn btn-secondary'; u.setAttribute('data-nx-ret-undo', ''); u.textContent = T('تراجع', 'Undo');
    u.onclick = function () { var ok = !!S.removeReturn(ret.id); tx.textContent = ok ? T('تم التراجع عن المرتجع', 'Return undone') : T('تعذر التراجع', 'Could not undo'); u.remove(); clearTimeout(tm); tm = setTimeout(kill, 3000); };
    h.appendChild(u); d.body.appendChild(h); tm = setTimeout(kill, 20000);
  }
  function openRet(num0) {
    if ($('nxRetBox')) return;
    var S = w.novaSales; if (!S) return;
    if (w.novaAuthUI && w.novaAuthUI.allow && !w.novaAuthUI.allow('sale.return')) return;
    var prev = d.activeElement, sale = null, busy = false, ov = d.createElement('div'); ov.id = 'nxRetBox'; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true'); ov.setAttribute('aria-labelledby', 'nxRetT'); ov.dir = en() ? 'ltr' : 'rtl';
    ov.innerHTML = '<form class="nx-rb-card" novalidate><h3 id="nxRetT">' + T('مرتجع على فاتورة', 'Return on an invoice') + '</h3>'
      + '<p class="nx-rb-sub">' + T('اكتب رقم الفاتورة؛ المرتجع بيتردّ بنفس طريقة الدفع الأصلية ومحتاج سبب مكتوب.', 'Type the invoice number; the refund goes back by the original payment method and needs a written reason.') + '</p>'
      + '<label for="nxRetNum">' + T('رقم الفاتورة', 'Invoice number') + '</label><div class="nx-rb-find"><input id="nxRetNum" type="text" autocomplete="off" dir="ltr" inputmode="text"><button type="button" class="btn btn-secondary" id="nxRetFind">' + T('بحث', 'Find') + '</button></div>'
      + '<div id="nxRetBody"></div><div id="nxRetErr" role="alert"></div>'
      + '<div class="nx-rb-btns"><button type="button" class="btn btn-secondary" id="nxRetClose">' + T('إغلاق', 'Close') + '</button></div></form>';
    d.body.appendChild(ov);
    var num = $('nxRetNum'), body = $('nxRetBody'), err = $('nxRetErr');
    function say(m) { err.textContent = m || ''; }
    function close() { d.removeEventListener('keydown', onKey, true); if (ov.parentNode) ov.parentNode.removeChild(ov); try { if (prev && prev.focus) prev.focus(); } catch (e) {} }
    function onKey(e) {
      if ($('novaSaleApproval')) return;
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(); }
      else if (e.key === 'Tab') { var f = [].slice.call(ov.querySelectorAll('input,button')).filter(function (x) { return !x.disabled && x.offsetParent !== null; }), i = f.indexOf(d.activeElement); if (!f.length) return; e.preventDefault(); f[(i + (e.shiftKey ? f.length - 1 : 1)) % f.length].focus(); }
    }
    function qtys() { var q = {}; [].forEach.call(body.querySelectorAll('input[data-i]'), function (x) { var v = Number(x.value); if (v > 0) q[x.getAttribute('data-i')] = v; }); return q; }
    function sum() {
      var sm = $('nxRetSum'); if (!sm || !sale) return; var q = S.quoteReturn(sale, qtys());
      sm.textContent = q.ok ? T('قيمة المرتجع: ', 'Refund: ') + M(q.amount) + CUR() + ' — ' + T('بنفس طريقة الدفع الأصلية (', 'by the original payment method (') + payOf(sale) + ')' : T('اختار كمية الأصناف اللي راجعة.', 'Pick the quantity of each returned item.');
    }
    function show() {
      sale = findInv(num.value); say(''); body.innerHTML = '';
      if (!sale) { say(num.value.trim() ? T('مفيش فاتورة بالرقم ده.', 'No invoice with that number.') : T('اكتب رقم الفاتورة.', 'Type the invoice number.')); return; }
      if (S.isCancelled(sale.id)) { say(T('الفاتورة دي ملغية بالفعل.', 'This invoice is already voided.')); sale = null; return; }
      var done = S.returnedQty(sale.id), rows = '', any = 0;
      sale.lines.forEach(function (l, i) { var left = l.qty - (done[i] || 0); if (left > 0) any++; rows += '<tr><td dir="auto">' + E(l.name) + '</td><td><bdi>' + E(l.qty) + '</bdi></td><td><bdi>' + E(done[i] || 0) + '</bdi></td><td><input type="number" min="0" max="' + left + '" step="1" value="0" data-i="' + i + '" aria-label="' + E(T('الكمية المرتجعة: ', 'Returned quantity: ') + l.name) + '"' + (left > 0 ? '' : ' disabled') + '></td></tr>'; });
      if (!any) { say(T('كل أصناف الفاتورة دي اترجعت قبل كده.', 'Everything on this invoice was already returned.')); sale = null; return; }
      body.innerHTML = '<p class="nx-rb-info">' + T('فاتورة ', 'Invoice ') + '<bdi>' + E(sale.number) + '</bdi> — ' + T('طريقة الدفع الأصلية: ', 'Original payment: ') + E(payOf(sale)) + '</p>'
        + '<table><thead><tr><th>' + T('الصنف', 'Item') + '</th><th>' + T('اتباع', 'Sold') + '</th><th>' + T('اترجع قبل كده', 'Returned') + '</th><th>' + T('راجع دلوقتي', 'Returning') + '</th></tr></thead><tbody>' + rows + '</tbody></table>'
        + '<label for="nxRetReason">' + T('سبب المرتجع (إجباري)', 'Reason (required)') + '</label><input id="nxRetReason" type="text" maxlength="200" autocomplete="off" dir="auto">'
        + '<div id="nxRetSum" class="nx-rb-sum" aria-live="polite"></div>'
        + '<div class="nx-rb-btns"><button type="submit" class="btn btn-primary" id="nxRetOk">' + T('تسجيل المرتجع', 'Record the return') + '</button><button type="button" class="btn btn-secondary" id="nxRetCx">' + T('إلغاء الفاتورة كاملة (باعتماد صاحب / مدير)', 'Void the whole invoice (owner / manager approval)') + '</button></div>';
      sum(); var first = body.querySelector('input[data-i]:not([disabled])'); if (first) first.focus();
    }
    function msgOf(r) { return r.error === 'reason' ? T('اكتب سبب المرتجع.', 'Type the reason.') : r.error === 'too-many' ? T('الكمية أكبر من المتبقي في الفاتورة.', 'More than what is left on the invoice.') : r.error === 'empty' ? T('اختار كمية الأصناف اللي راجعة.', 'Pick the quantity of each returned item.') : r.error === 'already-cancelled' ? T('الفاتورة دي ملغية بالفعل.', 'This invoice is already voided.') : T('تعذر تسجيل المرتجع.', 'Could not record the return.'); }
    function doReturn() {
      if (!sale || busy) return; var reason = ($('nxRetReason').value || '').trim();
      if (!reason) { say(T('اكتب سبب المرتجع.', 'Type the reason.')); $('nxRetReason').focus(); return; }
      var q = qtys(), dn = S.returnedQty(sale.id), left = sale.lines.reduce(function (t, l, i) { return t + l.qty - (dn[i] || 0) - (Number(q[i]) || 0); }, 0), qt = S.quoteReturn(sale, q);
      if (!qt.ok) { say(msgOf(qt)); return; }
      var feeOut = left === 0 && (Number(sale.deliveryFee) || 0) > 0 && !!w.__nxJobOut && w.__nxJobOut(sale); /* R37: after the order went out, its delivery fee goes back only with an owner / manager approval, and it is logged */
      var fin = function (ap) {
        busy = true; var r; try { r = S.addReturn(sale, q, reason, { by: who(), approvedBy: ap ? ap.approvedBy : '' }); } catch (e) { r = { ok: false }; } busy = false;
        if (!r || !r.ok) { say(msgOf(r || {})); return; }
        if (feeOut) record(['return', { r: T('رسم توصيل اتردّ بعد خروج الطلب — ', 'Delivery fee refunded after the order went out — ') + sale.number, a: Number(sale.deliveryFee) || 0, by: who(), ap: ap ? ap.approvedBy : (mgrNow() ? '' : lastAp) }, Date.now()]);
        close(); retToast(r.ret);
      };
      if (left === 0 && blind()) { // returning everything that is left empties the invoice = a void in money terms
        busy = true; var sl = sale;
        askAct(T('مرتجع كل الكمية الباقية', 'Return of everything that is left'), T('مرتجع كل الكمية الباقية في الفاتورة ' + sl.number + ' (' + M(qt.amount) + CUR() + ') بيصفّرها' + (feeOut ? ' وبيرجّع كمان رسم التوصيل ' + M(sl.deliveryFee) + CUR() + ' رغم إن الطلب خرج' : '') + '، فمحتاج اعتماد صاحب أو مدير غير الكاشير الحالي.', 'Returning everything left on invoice ' + sl.number + ' (' + M(qt.amount) + CUR() + ') empties it, so it needs an owner / manager other than the current cashier.'), 'return-all').then(function (ap) {
          busy = false; if (!ap) { say(T('مرتجع كل الكمية الباقية محتاج اعتماد صاحب / مدير.', 'Returning everything that is left needs owner / manager approval.')); return; } fin(ap);
        });
        return;
      }
      fin(null);
    }
    function doCancel() {
      if (!sale || busy) return; var reason = ($('nxRetReason').value || '').trim();
      if (!reason) { say(T('اكتب السبب الأول.', 'Type the reason first.')); $('nxRetReason').focus(); return; }
      if (!w.novaSaleApproval) { say(T('الإلغاء محتاج اعتماد صاحب / مدير.', 'Voiding needs owner / manager approval.')); return; }
      busy = true; var sl = sale;
      w.novaSaleApproval.request({ title: T('إلغاء فاتورة كاملة', 'Void the whole invoice'), message: T('إلغاء الفاتورة ' + sl.number + ' محتاج اعتماد صاحب أو مدير غير الكاشير الحالي.', 'Voiding invoice ' + sl.number + ' needs an owner / manager other than the current cashier.'), reason: 'cancel' }).then(function (ap) {
        busy = false; if (!ap) { say(T('اتلغى الطلب: مفيش اعتماد.', 'Not voided: no approval.')); return; }
        var r = S.cancelSale(sl, ap.unverified ? { reason: reason, by: who(), approvedBy: ap.approvedBy, unverified: true } : { reason: reason, role: ap.role || 'manager', by: who(), approvedBy: ap.approvedBy, approverId: ap.approverId }); /* R133: a role is written only when a real account gave it */
        if (!r || !r.ok) { say(T('تعذر إلغاء الفاتورة.', 'Could not void the invoice.')); return; }
        close(); if (typeof w.showToast === 'function') w.showToast(T('الفاتورة ' + sl.number + ' اتلغت باعتماد ' + ap.approvedBy + '.', 'Invoice ' + sl.number + ' voided, approved by ' + ap.approvedBy + '.'));
      });
    }
    ov.addEventListener('click', function (e) {
      var t = e.target; if (t === ov || t.closest('#nxRetClose')) close();
      else if (t.closest('#nxRetFind')) show();
      else if (t.closest('#nxRetCx')) doCancel();
    });
    ov.addEventListener('input', function (e) { if (e.target.matches && e.target.matches('input[data-i]')) { say(''); sum(); } else if (e.target.id === 'nxRetReason') say(''); else if (e.target === num) { sale = null; body.innerHTML = ''; say(''); } });
    ov.querySelector('form').addEventListener('submit', function (e) { e.preventDefault(); if (d.activeElement === num || !sale) show(); else doReturn(); });
    d.addEventListener('keydown', onKey, true);
    num.value = num0 != null ? String(num0) : lastNum(); if (num.value) show(); (sale ? body.querySelector('input[data-i]:not([disabled])') : num).focus(); num.select && !sale && num.select();
  }
  w.__nxRetBy = openRet;
  function retMenu() {
    var m = $('novaSaleMoreMenu'); if (!m || $('nxRetNumBtn')) return;
    var it = d.createElement('button'); it.type = 'button'; it.id = 'nxRetNumBtn'; it.className = 'nova-more-item'; it.textContent = T('مرتجع برقم فاتورة', 'Return by invoice number');
    it.addEventListener('click', function () { m.hidden = true; var b = $('btnSaleMore'); if (b) b.setAttribute('aria-expanded', 'false'); openRet(); });
    var ref = $('higMoreInvoices'); m.insertBefore(it, ref && ref.nextSibling ? ref.nextSibling : m.firstChild);
  }
  var CSS35 = '#nxUndoBar{position:fixed;left:24px;bottom:12px;width:520px;max-width:calc(100vw - 480px);z-index:900;display:flex;gap:12px;align-items:center;justify-content:space-between;padding:8px 12px;background:#14181d;color:#e7ebf0;border:1px solid #c9a54a;border-radius:12px;font-size:14px;line-height:1.5}#nxUndoBar button{min-height:44px;flex:none}'
    + 'html.nx-blind #novaDlvView .dlv-cust{display:none!important}';
  var CSS34 = '#nxRetBox{position:fixed;inset:0;z-index:100000;background:#0b0e12;display:flex;align-items:center;justify-content:center;padding:16px}'
    + '#nxRetBox .nx-rb-card{background:#1b2027;color:#e8eef3;border:1px solid #343b44;border-radius:12px;padding:18px;width:100%;max-width:560px;max-height:92vh;overflow:auto}'
    + '#nxRetBox h3{margin:0 0 8px;font-size:18px}#nxRetBox .nx-rb-sub{margin:0 0 10px;font-size:14px;line-height:1.6;color:#c6d0da}#nxRetBox label{display:block;margin:10px 0 4px;font-size:14px;color:#9eacb9}'
    + '#nxRetBox .nx-rb-find{display:flex;gap:8px}#nxRetBox input[type=text]{flex:1;min-height:44px;font-size:16px;padding:0 10px;border-radius:8px;border:1px solid #4a535e;background:#12161b;color:#e8eef3;width:100%}#nxRetBox .nx-rb-find button,#nxRetBox .nx-rb-btns button{min-height:44px;font-size:15px}'
    + '#nxRetBox table{width:100%;border-collapse:collapse;font-size:14px;margin-top:8px}#nxRetBox th,#nxRetBox td{padding:6px 8px;text-align:start;border-bottom:1px solid #343b44;vertical-align:middle}#nxRetBox th{color:#9eacb9;font-weight:600}'
    + '#nxRetBox td input[type=number]{width:80px;min-height:44px;font-size:16px;padding:0 8px;border-radius:8px;border:1px solid #4a535e;background:#12161b;color:#e8eef3}'
    + '#nxRetBox .nx-rb-info{margin:10px 0 0;font-weight:700;font-size:15px}#nxRetBox .nx-rb-sum{margin:10px 0 0;font-weight:700;color:#e9d28a;min-height:22px}#nxRetErr{color:#ff8a8f;min-height:20px;margin-top:8px;font-size:14px}'
    + '#nxRetBox .nx-rb-btns{display:flex;gap:8px;flex-wrap:wrap;margin-top:12px}#nxRetBox .nx-rb-btns button{flex:1;min-width:150px;white-space:normal;line-height:1.35;padding:6px 12px}'
    + '#novaQrErr #novaQrUse{display:block;margin-top:8px;min-height:44px}'
    + '.nx-rt{position:fixed;bottom:20px;inset-inline:0;margin:0 auto;width:fit-content;max-width:92vw;z-index:100000;background:#14181d;color:#e7ebf0;border:1px solid #c9a54a;border-radius:12px;padding:12px 16px;display:flex;gap:12px;align-items:center}.nx-rt button{min-height:44px}';

  /* ---------- R35: one-shot approvals, sale-screen undo bar, delivery / WhatsApp / credit-limit / held-delete / return-all gates ---------- */
  var lastAp = '', pendingHeldAp = '';
  function askAct(title, msg, reason) { // one approval for ONE action (does not open the owner screens for 10 minutes like askOwner)
    if (!blind()) return Promise.resolve({ approvedBy: mgrNow() ? who() : ((scGet(curScope()) || {}).ap || lastAp || who()), approverId: '', local: true });
    if (!w.novaSaleApproval) return Promise.resolve(null);
    return w.novaSaleApproval.request({ title: title, message: msg, reason: reason }).then(function (ap) { if (ap) lastAp = ap.approvedBy; return ap; });
  }
  function runUndo(sg) { // 'ok' | 'busy' | 'fail': the one place that undoes the last action (activity-log bar and sale-screen bar)
    var S0 = w.novaSales, ok = false;
    try {
      if (sg.k === 'clear') {
        var ln = w.novaCartLines && w.novaCartLines(); if (ln && ln.length) return 'busy';
        if (!(sg.snap && w.__nxRestoreCart)) return 'fail';
        w.__nxClr = null; if (w.novaSwitchPage && (d.body.dataset.activePage || 'sale') !== 'sale') w.novaSwitchPage('sale');
        w.__nxRestoreCart(sg.snap); record(['undo', { r: T('تراجع عن مسح الفاتورة', 'Invoice clear undone'), a: sg.a, by: who() }, Date.now()]); ok = true;
      } else if (sg.k === 'return') ok = !!S0.removeReturn(sg.id); // the wrapper writes the opposite line
      else if (sg.k === 'held' && w.__nxHeldRestore) { ok = !!w.__nxHeldRestore(sg.rec); if (ok) { slotClear(); record(['undo', { r: 'تم حذف الفاتورة المعلقة', a: sg.rec && sg.rec.total, by: who() }, Date.now()]); } }
      else if (sg.k === 'line' && w.__nxDel) { var f = w.__nxDel; w.__nxDel = null; f.run(); ok = true; slotClear(); record(['undo', { r: f.msg, a: f.a, by: who() }, Date.now()]); }
    } catch (er) { ok = false; }
    return ok ? 'ok' : 'fail';
  }
  /* R77 (Nova #9): «تراجع» inside the sale-done card: voids THIS sale through the normal cancel path (approval unless the cashier is a manager) and puts its items back in the invoice */
  d.addEventListener('click', function (e) {
    var b = e.target && e.target.closest && e.target.closest('#novaSaleDone [data-act=undo]'); if (!b) return;
    e.preventDefault(); e.stopPropagation(); e.stopImmediatePropagation();
    var c = $('novaSaleDone'); w.__nxUndoSale(c && c.__sale, w.__nxLastCart, c);
  }, true);
  w.__nxUndoSale = function (sl, lc, c) { /* R80: ONE undo for the sale-done card and for the chip that stays on every screen */
    var S = w.novaSales, say = function (m) { if (typeof w.showToast === 'function') w.showToast(m); };
    if (!sl || !S || !lc || lc.no !== String(sl.number) || !w.__nxRestoreCart) { say(T('مفيش تراجع متاح للبيعة دي.', 'No undo is available for this sale.')); return; }
    if ((w.novaCartLines && w.novaCartLines().length)) { say(T('في أصناف في الفاتورة الحالية — فضّيها أو كمّل بيعها الأول.', 'The current invoice has items — finish or clear it first.')); return; }
    if (sl.__busy) return; sl.__busy = true;
    var young = Date.now() - (Date.parse(sl.at) || 0) <= 20000 + 1500; /* R78 (Nova #4): the first 20 seconds need no approval (it is the cashier's own just-made sale); later an owner / manager approves */
    (young ? Promise.resolve({ approvedBy: T('تراجع فوري ≤20ث — بدون اعتماد', 'Immediate undo ≤20 s — no approval'), approverId: '', local: true, own: true }) : askAct(T('تراجع عن البيع', 'Undo the sale'), T('التراجع عن الفاتورة ' + sl.number + ' (' + M(sl.total) + CUR() + ') بيلغيها ويرجّع الأصناف للفاتورة — محتاج اعتماد صاحب / مدير غير الكاشير الحالي.', 'Undoing invoice ' + sl.number + ' voids it and puts the items back — needs an owner / manager other than the current cashier.'), '')).then(function (ap) {
      sl.__busy = false; if (!ap) { say(T('اتلغى التراجع: مفيش اعتماد.', 'Undo cancelled: no approval.')); return; }
      var r = S.cancelSale(sl, { reason: young ? T('تراجع فوري عن البيع (خلال 20 ثانية، من غير اعتماد)', 'Immediate undo of the sale (within 20 s, no approval)') : T('تراجع عن البيع (بعد 20 ثانية، باعتماد مدير)', 'Undo of the sale (after 20 s, manager approval)'), role: 'manager', by: who(), approvedBy: ap.approvedBy, approverId: ap.approverId || '' });
      if (!r || !r.ok) { say(T('تعذر التراجع عن البيع.', 'Could not undo the sale.')); return; }
      try { w.__nxRestoreCart(lc.snap); } catch (er) { /* the sale is void; the items are on the receipt */ }
      record(['undo', { r: T('تراجع فوري عن البيع ' + sl.number, 'Immediate undo of sale ' + sl.number), a: Number(sl.total) || 0, by: who() }, Date.now()]);
      if (c) { c.classList.remove('show'); }
      say(T('البيع ' + sl.number + ' اتلغى والأصناف رجعت للفاتورة.', 'Sale ' + sl.number + ' voided; the items are back in the invoice.')); sl.__undone = 1;
    });
  };
  /* R80 (Nova #5): a fixed «تراجع آخر بيعة» chip stays on every screen for the 20 free seconds after a sale, then goes; after that the way back is the return by invoice number */
  (function () {
    var chip = null, cur = null, FREE = 20000;
    function tick() {
      var c = $('novaSaleDone'), s = c && c.__sale; if (s && (!cur || String(cur.number) !== String(s.number))) cur = s;
      var lc = w.__nxLastCart, left = cur ? FREE - (Date.now() - (Date.parse(cur.at) || 0)) : -1;
      var ok = cur && !cur.__undone && left > 0 && lc && lc.no === String(cur.number);
      if (!ok) { if (chip) { chip.remove(); chip = null; var bd = $('nxUndoBand'); if (bd) bd.remove(); d.documentElement.classList.remove('nx-undo-on'); } return; }
      if (!chip) { chip = d.createElement('button'); chip.type = 'button'; chip.id = 'nxUndoChip'; chip.setAttribute('role', 'status'); chip.style.cssText = 'position:fixed;inset-block-end:18px;inset-inline-start:18px;z-index:99990;min-height:56px;min-width:56px;padding:0 24px;border-radius:14px;border:2px solid #0b6ea8;background:#fff;color:#0b4f78;font:700 18px Cairo,sans-serif;box-shadow:0 4px 16px rgba(0,0,0,.2);cursor:pointer';
        chip.addEventListener('click', function () { var s2 = cur, l2 = w.__nxLastCart; if (!s2) return; if ((d.body.dataset.activePage || 'sale') !== 'sale' && w.novaSwitchPage) w.novaSwitchPage('sale'); setTimeout(function () { w.__nxUndoSale(s2, l2, $('novaSaleDone')); }, 350); }); var band = d.createElement('div'); band.id = 'nxUndoBand'; d.body.appendChild(band); d.body.appendChild(chip); d.documentElement.classList.add('nx-undo-on'); if (!$('nxUndoCss')) { var st = d.createElement('style'); st.id = 'nxUndoCss'; st.textContent = 'html.nx-undo-on body:not([data-active-page=sale]) #novaPageView.nova-page-view:not(#a#a#a#a#a#a#a#a#a#a#a#a){padding-bottom:100px!important}#nxUndoBand{position:fixed;inset-inline:0;bottom:0;height:80px;background:#fff;border-top:1px solid #cfd6dd;box-shadow:0 -4px 12px rgba(0,0,0,.08);z-index:99989}body[data-active-page=sale] #nxUndoBand{display:none}body[data-active-page=sale] #nxUndoChip{inset-inline-start:auto!important;inset-inline-end:18px!important}#nxUndoChip{inset-block-end:12px!important}body[data-active-page=sale] #nxUndoChip{inset-block-end:18px!important}'; d.head.appendChild(st); } } /* R81 (Nova #2): room under the page, so the chip never sits on the last data row */
      var tx = T('تراجع آخر بيعة ' + cur.number + ' — ' + Math.ceil(left / 1000) + ' ث', 'Undo last sale ' + cur.number + ' — ' + Math.ceil(left / 1000) + ' s'); if (chip.textContent !== tx) chip.textContent = tx;
    }
    setInterval(tick, 400);
  })();
  function undoSlot() { // this cashier's own newest undoable action, only while it can still be undone (no day totals, nothing of anybody else's)
    var sg = slotGet(); if (!sg || !/^(clear|return|held)$/.test(sg.k)) return null;
    if (sg.by && sg.by !== who()) return null;
    if (sg.k === 'return' && !(w.novaSales && (w.novaSales.returns() || []).some(function (x) { return x.id === sg.id; }))) return null;
    if (sg.k === 'clear' && !(sg.snap && w.__nxRestoreCart)) return null;
    if (sg.k === 'held' && !(sg.rec && w.__nxHeldRestore)) return null;
    return sg;
  }
  function undoBar() {
    var pg = d.body && d.body.dataset.activePage || 'sale', bar = $('nxUndoBar'), sg = pg === 'sale' && !purchOpen() ? undoSlot() : null;
    if (!sg) { if (bar) bar.remove(); return; }
    var key = sg.k + '|' + sg.at + '|' + (en() ? 'e' : 'a'); if (bar && bar.getAttribute('data-k') === key) return;
    if (!bar) {
      bar = d.createElement('div'); bar.id = 'nxUndoBar'; bar.setAttribute('role', 'status'); bar.dir = en() ? 'ltr' : 'rtl'; d.body.appendChild(bar);
      bar.addEventListener('click', function (e) {
        if (!e.target.closest('[data-nx-undo]')) return; var s2 = undoSlot(); if (!s2) { sched(); return; }
        var rs = runUndo(s2), tt = typeof w.showToast === 'function' ? w.showToast : null;
        if (tt) tt(rs === 'busy' ? T('فيه فاتورة شغالة دلوقتي: خلّصها أو امسحها الأول وبعدين تراجع.', 'There is an invoice in progress: finish or clear it first, then undo.') : rs === 'ok' ? (s2.k === 'clear' ? T('رجعت الفاتورة بأصنافها وطريقة الدفع.', 'The invoice is back with its items and payment.') : T('تم التراجع.', 'Undone.')) : T('تعذر التراجع.', 'Could not undo.'));
        sched();
      });
    }
    bar.setAttribute('data-k', key);
    bar.innerHTML = '<span>' + T('آخر عملية قابلة للتراجع: ', 'Last undoable action: ') + '<b>' + E((KIND[sg.k] || [sg.k, sg.k])[en() ? 1 : 0]) + '</b> ' + E(sg.ref || '') + (sg.a != null && isFinite(Number(sg.a)) ? ' — <bdi>' + M(sg.a) + CUR() + '</bdi>' : '') + '</span><button type="button" class="btn btn-secondary" data-nx-undo>' + T('تراجع', 'Undo') + '</button>';
  }
  /* delivery: cash with the drivers and driver management are owner-only; the cashier keeps the counts and the operational states */
  function dlvGate() { /* R64 (owner decision 6): before the delivery approval the page shows GENERAL counts and statuses only — no courier names, no amounts, no on-account/cash lines; custody, adding a courier and collecting stay behind the delivery approval alone */
    var v = $('novaDlvView'); if (!v || v.hidden) return;
    var bl = blind('drv'), su = $('nxDlvUnlock');
    v.classList.toggle('nx-dlv-blind', bl);
    if (bl) [].slice.call(v.querySelectorAll('.nx-kc, .dlv-job-money, .nx-pm')).forEach(function (x) { if (x.classList.contains('nx-kc')) x.remove(); });
    if (!bl) { if (su) su.remove(); return; }
    var host = v.querySelector('.dlv-rail') || v;
    if (su && su.parentNode !== host) { su.remove(); su = null; }
    if (!su) {
      su = d.createElement('div'); su.id = 'nxDlvUnlock'; su.className = 'nx-su'; su.setAttribute('role', 'note');
      su.innerHTML = '<span>' + T('الأعداد والحالات عامة. مبالغ العهدة والتحصيل وأسماء الطيارين بتظهر بعد اعتماد صاحب / مدير (10 دقايق).', 'Counts and statuses are general. Custody and collection amounts and courier names appear after an owner / manager approval (10 minutes).') + '</span><button type="button" class="btn btn-secondary">' + T('افتح العهدة والتحصيل', 'Unlock custody and collection') + '</button>';
      su.querySelector('button').addEventListener('click', function () { askOwner(LB.drv).then(function (ok) { if (ok && w.novaDelivery && w.novaDelivery.load) w.novaDelivery.load(); }); });
      host.insertBefore(su, host.firstChild);
    }
  }
  d.addEventListener('submit', function (e) { // what the owner did with the drivers is logged under his approval
    var f = e.target && e.target.closest && e.target.closest('#novaDlvView [data-dlv-form]'); if (!f) return;
    var k = f.getAttribute('data-dlv-form'), nm = f.querySelector('[name=name]'), am = f.querySelector('[name=amount]');
    if (k === 'driver') record(['drv', { r: T('إضافة طيار: ', 'Driver added: ') + (nm ? nm.value.trim() : ''), by: who(), ap: mgrNow() ? '' : lastAp }, Date.now()]);
    else if (k === 'settle') record(['drv', { r: T('استلام نقدية من طيار', 'Cash received from a driver'), a: am ? Number(String(am.value).replace(',', '.')) : null, by: who(), ap: mgrNow() ? '' : lastAp }, Date.now()]);
  }, true);
  /* held-invoice delete needs the owner / manager (resume stays with the cashier) */
  var heldBusy = 0;
  function heldAsk(t) {
    if (heldBusy) return; heldBusy = 1;
    var id = t.getAttribute('data-held-delete') || t.getAttribute('data-rail-delete'), rec = null;
    try { rec = (J('nova-rx-held-invoices-v1', []) || []).filter(function (x) { return x && x.id === id; })[0]; } catch (e) {}
    var nm = rec ? String(rec.saleNumber || rec.tmp || rec.id) : '', tot = rec && rec.total != null ? M(rec.total) + CUR() : '—', by = rec && rec.by ? rec.by : '—';
    askAct(T('حذف فاتورة معلّقة', 'Delete a held invoice'), T('حذف الفاتورة المعلّقة ' + nm + '\nالمبلغ: ' + tot + ' — الكاشير: ' + by + '\nمحتاج اعتماد صاحب أو مدير غير الكاشير الحالي.', 'Delete held invoice ' + nm + '\nAmount: ' + tot + ' — cashier: ' + by + '\nNeeds an owner / manager other than the current cashier.'), 'held-delete').then(function (ap) {
      heldBusy = 0; if (!ap) return;
      pendingHeldAp = ap.approvedBy; byp = 1; try { t.click(); } finally { byp = 0; pendingHeldAp = ''; }
    });
  }
  /* credit limit: the field is locked for the cashier; setting / raising a limit needs one approval and is logged */
  var limTok = null, limAsk = 0;
  function limLock() {
    var f = $('novaQrLimit'); if (!f) return;
    if (!blind() || (limTok && Date.now() < limTok.until)) { if (f.dataset.nxLock) { f.removeAttribute('readonly'); f.removeAttribute('tabindex'); delete f.dataset.nxLock; } return; }
    if (f.dataset.nxLock) return;
    f.dataset.nxLock = '1'; f.readOnly = true; f.tabIndex = -1; f.value = ''; f.placeholder = T('الافتراضي صفر — أي حد ائتمان باعتماد صاحب', 'Default 0 — any limit needs owner approval');
  }
  function limPrompt(e) {
    var f = e.target; if (!f || f.id !== 'novaQrLimit' || !f.dataset.nxLock) return;
    e.preventDefault(); if (e.type === 'focusin') f.blur(); if (limAsk) return; limAsk = 1;
    askAct(T('حد الائتمان للعميل', 'Customer credit limit'), T('تحديد حد ائتمان للعميل محتاج اعتماد صاحب أو مدير غير الكاشير الحالي.', 'Setting a credit limit needs an owner / manager other than the current cashier.'), 'credit-limit').then(function (ap) {
      limAsk = 0; if (!ap) return; limTok = { ap: ap.approvedBy, until: Date.now() + 3 * 60 * 1000 }; limLock(); f.focus();
    });
  }
  d.addEventListener('mousedown', limPrompt, true); d.addEventListener('focusin', limPrompt, true);
  function limWrap() {
    var C = w.novaCreditLimit; if (!C || C.__nx35 || typeof C.setLimit !== 'function') return;
    C.__nx35 = 1; var sl = C.setLimit;
    C.setLimit = function (id, value, by) {
      var tk = limTok && Date.now() < limTok.until ? limTok : null;
      if (blind() && !tk) throw new Error('approval');
      var res = sl.apply(this, arguments);
      try {
        var cs = J('nova-rx-demo-customers-v1', []) || [], c = cs.filter(function (x) { return String(x.id) === String(id); })[0];
        record(['limit', { r: (c ? c.name : String(id)) + ' → ' + (res == null ? T('صفر', '0') : M(res) + CUR()), a: res, by: who(), ap: tk ? tk.ap : (mgrNow() ? '' : lastAp) }, Date.now()]);
      } catch (e) {}
      if (tk) limTok = null;
      return res;
    };
  }

  /* ---------- R32 3. preview-only test data: one product per stock state (never on the real pharmacy link) ---------- */
  function seedPreview() {
    if (!/nova-rx-fb1218/.test(location.hostname)) return true;
    var C = w.novaCatalogApi, S = w.novaStock; if (!C || !C.addItem || !S || !S.addLot || !S.keyOf || !w.NOVA_DEMO || !w.NOVA_DEMO.products) return false;
    var day = function (n) { return new Date(Date.now() + n * 864e5).toISOString().slice(0, 10); };
    [['6229900320001', '[تجريبي] متوفر بصلاحية بعيدة', 20, 'LA', 400, 50], ['6229900320002', '[تجريبي] قرب الانتهاء', 30, 'LB', 30, 20], ['6229900320003', '[تجريبي] منتهي الصلاحية', 40, 'LC', -20, 10], ['6229900320004', '[تجريبي] مخزون غير مؤكد', 50, '', 0, 0]].forEach(function (x) {
      var p = prodOf(x[0]); if (!p && w.__nxArchBc(x[0], x[1])) return; if (!p) { try { p = C.addItem({ name: x[1], barcode: x[0], price: x[2], pack: 'علبة' }).item; } catch (e) { return; } }
      if (!p || !x[3]) return; var k = S.keyOf(p); if (!S.hasLots(k)) S.addLot({ key: k, name: p.name, lot: x[3], expiry: day(x[4]), qty: x[5], cost: 5 });
    });
    return true;
  }
  (function seedLoop() { var n = 0, iv = setInterval(function () { var ok = false; try { ok = seedPreview(); } catch (e) { ok = false; } if (ok || ++n > 40) clearInterval(iv); }, 1500); })();

  /* ---------- one debounced pass over the screen ---------- */
  var pend = 0, wrapped = false, lastSR = null;
  function pass() {
    pend = 0;
    try { if (!wrapped) wrapped = wrapCore() && wrapDone(); } catch (e) {}
    try { wrapDone(); decRows(); decCustomer(); decPicker(); decHeader(); decInvoices(); decReceipt(); logButton(); retMenu(); undoBar(); dlvGate(); limLock(); limWrap(); gatePage(); scopeChip(); archPass(); firstPass(); var sr = w.novaShiftReady && w.novaShiftReady(), sk = sr ? sr.ok + '|' + sr.name : ''; if (sk !== lastSR) { lastSR = sk; if (w.__nxPaintGo) w.__nxPaintGo(); } } catch (e) { /* decoration must never break the sale screen */ }
  }
  /* R63: the open approval is always visible: who (unverified), which scope, the time left and «قفل». The stock screen draws it inside its filter row (app/608); every other scoped page gets this small pill at the bottom. */
  /* R231: the compact Settings chip shows WHOLE MINUTES of approval left (no ticking seconds — a cashier under pressure does not need them, and nothing on the page changes every second) */
  function mins(ms) { var m = Math.max(0, Math.ceil(ms / 60000)); return m < 1 ? T('أقل من دقيقة', 'Under 1 min left') : en() ? m + ' min left' : 'باقي ' + m + (m === 1 ? ' دقيقة' : m === 2 ? ' دقيقتين' : m <= 10 ? ' دقايق' : ' دقيقة'); }
  function mmss(ms) { var t = Math.max(0, Math.ceil(ms / 1000)), h = Math.floor(t / 3600), m = Math.floor((t % 3600) / 60), x = t % 60; return en() ? (h ? h + 'h ' : '') + (h || m ? m + 'm ' : '') + x + 's' : (h ? h + 'س ' : '') + (h || m ? m + 'د ' : '') + x + 'ث'; } /* R92: the clock names its units (hours / minutes / seconds) so «11:57» can never be read as minutes */
  w.__nxFmtLeft = mmss;
  function clk(ms) { var t = Math.max(0, Math.ceil(ms / 1000)); if (t >= 3600) return mmss(ms); var m = Math.floor(t / 60), x = t % 60; return (m < 10 ? '0' : '') + m + ':' + (x < 10 ? '0' : '') + x; } w.__nxClkF = clk; /* R198: renamed (old name clashed with 110) */ /* R162 8: the delivery pill counts as 09:59 — always five characters, so nothing beside it ever moves */
  function scopeChip() {
    var el = $('nxScopeChip'), ss = w.__nxK.sess(), pg = d.body && d.body.dataset.activePage || 'sale', show = !!ss.scope && !ss.mgr && ss.open && (pg !== 'products' || (function () { try { return !!(w.novaPurShell && w.novaPurShell.isOpen && w.novaPurShell.isOpen()); } catch (e2) { return false; } })()) && !$('novaSaleApproval') && !d.documentElement.classList.contains('nova-embed');
    if (!show) { if (el) el.remove(); d.documentElement.classList.remove('nx-chip-pur'); return; }
    var pur0 = false; try { pur0 = !!(w.novaPurShell && w.novaPurShell.isOpen && w.novaPurShell.isOpen()); } catch (e0) { pur0 = false; }
    var low = !pur0 && (!!ACC[ss.scope] || (pg === 'settings' && ss.scope === 'settings')) && ss.left > 0 && ss.left < ACC_WARN; /* R123 (Nova 8): the last 2 minutes — a quiet line in the chip says how long is left, and one button renews */
    var set0 = !pur0 && pg === 'settings'; /* R229 6: in Settings the bar is ONE compact line inside the rail slot: name · countdown · lock */
    var h = set0 ? '<span><b>' + E(ss.shAp) + '</b></span><span class="nx-sc-t" data-nx-left data-nx-mins>' + mins(ss.left) + '</span><button type="button" class="nx-sc-renew" data-nx-screnew>' + T('جدّد', 'Renew') + '</button><button type="button" data-nx-sclock>' + T('قفل', 'Lock') + '</button>' : pur0 ? '<span><b>' + E(ss.shAp) + '</b></span><button type="button" data-nx-sclock>' + T('قفل الاعتماد', 'Lock approval') + '</button>' /* R112 (fan-boy 9): over the orders screen the chip is only who approved + «قفل» — no live seconds, no scope label (the 10-minute lock itself is unchanged) */ : '<span>' + T('اعتماد صاحب/مدير شغال: ', 'Active approval: ') + '<b>' + E(ss.shAp) + '</b></span><span class="nx-sc-n">' + E(ACC[ss.scope] ? w.__nxK.scLabel('reports') : (ss.scopeLabel || ss.scope)) + '</span>' + (low ? '<span class="nx-sc-w">' + T('هيخلص بعد', 'ends in') + '</span>' : '') + '<span class="nx-sc-t" data-nx-left>' + mmss(ss.left) + '</span>' + (low ? '<button type="button" class="nx-sc-renew" data-nx-screnew>' + T('جدّد', 'Renew') + '</button>' : '') + '<button type="button" data-nx-sclock>' + T('قفل الاعتماد', 'Lock approval') + '</button>';
    if (!el) { el = d.createElement('div'); el.id = 'nxScopeChip'; el.setAttribute('role', 'status'); el.dir = en() ? 'ltr' : 'rtl'; d.body.appendChild(el); el.addEventListener('mousedown', function (e) { if (e.target.closest('[data-nx-screnew]')) e.preventDefault(); }); /* R123: pressing «جدّد» never takes the keyboard away from the field being typed in */ el.addEventListener('click', function (e) { if (e.target.closest('[data-nx-screnew]')) { w.__nxK.extend(); return; } if (e.target.closest('[data-nx-sclock]')) { var sc0 = curScope(); w.__nxK.lock(STK[sc0] ? sc0 : undefined); } }); }
    var key = ss.shAp + '|' + ss.scope + '|' + ss.unv + '|' + (pur0 ? 'p' : '') + '|' + (low ? 'low' : '') + '|' + (set0 ? 's' : '') + '|' + (en() ? 'e' : 'a'); el.classList.toggle('nx-sc-low', low); el.classList.toggle('nx-sc-long', String(ss.shAp || '').length > 24); el.classList.toggle('nx-sc-xl', String(ss.shAp || '').length > 60); el.title = String(ss.shAp || ''); if (el.__k !== key) { el.__k = key; el.innerHTML = h; } /* R125 (Nova 1): a very long approver name wraps inside the pill (smaller type), so the pill keeps a sane width */
    /* R75 (Nova #8): ONE fixed, declared place — the bottom-left corner of the screen, on every screen. Over the orders / receiving shell that corner is a band of its own: the page above it is made shorter, so the pill covers no button and no text there (nothing to guess or to move) */
    var pur = false; try { pur = !!(w.novaPurShell && w.novaPurShell.isOpen && w.novaPurShell.isOpen()); } catch (e1) { pur = false; }
    d.documentElement.classList.toggle('nx-chip-pur', pur);
    if (el.__pos) { el.__pos = ''; el.style.left = el.style.right = el.style.top = el.style.bottom = ''; }
  }
  setInterval(function () { /* the clock of every open approval: the numbers tick, and the end of the 10 minutes locks the content at once */
    var ss = w.__nxK && w.__nxK.sess(); if (!ss || !ss.scope || ss.mgr) return;
    [].forEach.call(d.querySelectorAll('[data-nx-left]'), function (n) { var t = n.hasAttribute('data-nx-clk') ? clk(ss.left) : n.hasAttribute('data-nx-mins') ? mins(ss.left) : mmss(ss.left); if (n.textContent !== t) n.textContent = t; });
    if (!ss.open) sched();
    var chipEl = $('nxScopeChip'); if (chipEl && (ACC[ss.scope] || ss.scope === 'settings') && ((ss.left > 0 && ss.left < ACC_WARN) !== chipEl.classList.contains('nx-sc-low'))) sched(); /* R123: the chip turns into the quiet «ends in … / Renew» state exactly at 2 minutes left */
    /* R70 (Nova): a warning 15 minutes before the approval ends (once per approval), with the renew button in the pill */
    if ((STK[ss.scope] || FAM[ss.scope]) && ss.left > 0 && ss.left < ACC_WARN) { if (w.__nxWarned !== ss.shAp) { w.__nxWarned = ss.shAp; try { w.__nxK.toast(T('الاعتماد هيخلص بعد أقل من دقيقتين — اضغط «جدّد» في الشريط وهتكمل في نفس المكان.', 'The approval ends in under 2 minutes — press «Renew» in the bar and you stay where you are.')); } catch (e) { /* kept */ } } } else if (ss.left >= ACC_WARN) w.__nxWarned = null;
  }, 1000);

  /* R213 7: curated list of known approvers */
  var APV = 'nova-rx-approvers-v2';
  function apvList() { try { var l = JSON.parse(localStorage.getItem(APV) || '[]'); return Array.isArray(l) ? l.filter(function (x) { return typeof x === 'string' && x.trim(); }) : []; } catch (e) { return []; } }
  w.novaApprovers = { list: apvList, add: function (name, by, unv, at) { name = String(name || '').replace(/\s+/g, ' ').trim().slice(0, 40); if (name.length < 3) return false; var l = apvList(); if (l.indexOf(name) >= 0) return true; if (typeof at === 'number' && at >= 0 && at < l.length) l.splice(at, 0, name); else l.push(name); /* R241: an undone removal comes back in its own place */ try { localStorage.setItem(APV, JSON.stringify(l.slice(-12))); } catch (e) { return false; } try { w.novaActivity.add('apradd', { r: T('إضافة معتمد معروف: ' + name, 'Known approver added: ' + name), by: by || who(), ap: by || '', unv: !!unv }); } catch (e) { /* best effort */ } return true; }, remove: function (name, by, unv) { var l = apvList().filter(function (x) { return x !== name; }); try { localStorage.setItem(APV, JSON.stringify(l)); w.novaActivity.add('apradd', { r: T('إزالة معتمد معروف: ' + name, 'Known approver removed: ' + name), by: by || who(), ap: by || '', unv: !!unv }); } catch (e) { /* best effort */ } } };
  function apvCard() {
    var g = d.querySelector('.nova-settings-grid'); if (!g || $('novaApproversCard')) return;
    var c = d.createElement('div'); c.className = 'nova-setting-card'; c.id = 'novaApproversCard';
    c.innerHTML = '<h3></h3><p></p><div class="nx-apv-list" role="list"></div><div class="nx-apv-add"><input type="text" id="novaApvName" maxlength="40" autocomplete="off"><button type="button" class="btn btn-secondary" id="novaApvAdd"></button></div><div class="nx-apv-msg" role="status"></div>';
    q1(c, 'h3').textContent = T('المعتمدون المعروفون', 'Known approvers'); q1(c, 'p').textContent = T('الأسماء دي بتظهر كأزرار في شاشة الاعتماد. أي اسم بيتكتب يدويًا في شاشة الاعتماد ما بيتحفظش هنا. الإضافة والمسح بيحتاجوا اعتماد صاحب / مدير وبيتسجلوا.', 'These names show as buttons in the approval window. A name typed by hand there is never saved here. Adding or removing needs an owner / manager approval and is logged.');
    q1(c, '#novaApvName').placeholder = T('اسم المعتمد الجديد', 'New approver name'); q1(c, '#novaApvName').setAttribute('aria-label', T('اسم المعتمد الجديد', 'New approver name')); q1(c, '#novaApvAdd').textContent = T('إضافة باعتماد', 'Add with approval');
    g.appendChild(c); apvDraw(c);
    q1(c, '#novaApvAdd').addEventListener('click', function () {
      var inp = q1(c, '#novaApvName'), nm = inp.value.replace(/\s+/g, ' ').trim(), msg = q1(c, '.nx-apv-msg'), anc0 = w.__nxAnc ? w.__nxAnc(q1(c, '#novaApvAdd')) : null; if (nm.length < 3) { msg.textContent = T('اكتب اسم المعتمد الأول (3 حروف على الأقل).', 'Type the approver name first (3 letters at least).'); msg.className = 'nx-apv-msg nx-apv-bad'; inp.setAttribute('aria-invalid', 'true'); inp.focus(); return; } inp.removeAttribute('aria-invalid'); msg.className = 'nx-apv-msg'; /* R229 2: the hint shows at once under the field, in red, and the field is marked */
      if (!w.novaSaleApproval) return; msg.textContent = '';
      w.novaSaleApproval.request({ title: T('اعتماد إضافة معتمد معروف', 'Approve adding a known approver'), message: T('الاسم: ' + nm + '. بعد الاعتماد بيظهر كزر في شاشة الاعتماد. الإضافة بتتسجل في سجل النشاط.\nالمعتمد لازم يكون شخص غير الاسم المضاف.', 'Name: ' + nm), strict: false }).then(function (a) {
        if (!a) return; var by = String(a.approvedBy || '').trim(); if (by.replace(/\s+/g, ' ').toLowerCase() === nm.toLowerCase()) { msg.textContent = T('المعتمد لازم يكون غير الاسم المضاف.', 'The approver must be someone other than the added name.'); return; }
        if (w.novaApprovers.add(nm, by, a.unverified)) { inp.value = ''; apvDraw(c); msg.textContent = ''; /* R241 item 8: ONE message in ONE place — the toast in the reserved message place, no second «اتضاف» line */ if (anc0) anc0.ts = Date.now(); if (w.__nxSetRec) w.__nxSetRec(T('اتضاف معتمد: ' + nm, 'Approver added: ' + nm), function () { w.novaApprovers.remove(nm, by, a.unverified); apvDraw(c); msg.textContent = ''; }, function () { return T('رجع من غير معتمد: ' + nm, 'Back without approver: ' + nm); }, anc0); /* R229 3 */ }
      });
    });
    q1(c, '#novaApvName').addEventListener('input', function () { var m0 = q1(c, '.nx-apv-msg'); if (m0 && m0.textContent && !m0.querySelector('#nxSetToast')) { m0.textContent = ''; m0.className = 'nx-apv-msg'; } q1(c, '#novaApvName').removeAttribute('aria-invalid'); });
    c.addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('[data-apv-del]'); if (!b || !w.novaSaleApproval) return; var nm = b.getAttribute('data-apv-del'), at1 = apvList().indexOf(nm), anc1 = w.__nxAnc ? w.__nxAnc(b) : null, msg1 = q1(c, '.nx-apv-msg'); if (msg1 && !msg1.querySelector('#nxSetToast')) { msg1.textContent = ''; msg1.className = 'nx-apv-msg'; } /* R241 items 1/8: the press is measured NOW (the approval window can stay open for a long time) and the old message line goes away with this action */
      w.novaSaleApproval.request({ title: T('اعتماد مسح معتمد معروف', 'Approve removing a known approver'), message: T('الاسم: ' + nm + '. المسح بيتسجل في سجل النشاط.', 'Name: ' + nm), strict: false }).then(function (a) { if (!a) return; var by2 = String(a.approvedBy || ''); w.novaApprovers.remove(nm, by2, a.unverified); apvDraw(c); if (anc1) anc1.ts = Date.now(); if (w.__nxSetRec) w.__nxSetRec(T('اتمسح معتمد: ' + nm, 'Approver removed: ' + nm), function () { w.novaApprovers.add(nm, by2, a.unverified, at1); apvDraw(c); }, function () { return T('رجع معتمد: ' + nm, 'Approver back: ' + nm); }, anc1); }); });
  }
  function apvDraw(c) { var l = q1(c, '.nx-apv-list'), nm = apvList(); l.textContent = ''; if (!nm.length) { var e0 = d.createElement('div'); e0.className = 'nx-apv-none'; e0.textContent = T('مفيش معتمدين معروفين لسه. الحسابات (صاحب / مدير) بتظهر تلقائيًا.', 'No known approvers yet. Owner / manager accounts show automatically.'); l.appendChild(e0); return; }
    nm.forEach(function (n) { var row = d.createElement('div'); row.className = 'nx-apv-row'; row.setAttribute('role', 'listitem'); var sp = d.createElement('span'); sp.textContent = n; var b = d.createElement('button'); b.type = 'button'; b.className = 'btn btn-secondary'; b.setAttribute('data-apv-del', n); b.textContent = T('مسح', 'Remove'); row.appendChild(sp); row.appendChild(b); l.appendChild(row); }); }
  function q1(root, sel) { return root.querySelector(sel); }
  function sched() { if (!pend) pend = requestAnimationFrame(function () { try { apvCard(); } catch (e) { /* the card is optional */ } pass(); }); }
  function boot() {
    pass();
    new MutationObserver(sched).observe(d.body, { childList: true, subtree: true });
    w.addEventListener('storage', sched);
    setInterval(sched, 2500); // the shift / ledger can change without any DOM change in this tab
  }
  if (d.readyState === 'loading') d.addEventListener('DOMContentLoaded', boot); else boot();

  /* ---------- R63 (owner of the pharmacy): who did what on the stock — ONE writer for the activity log and the item movement ---------- */
  var IEK = 'nova-rx-item-events-v1', ARK = 'nova-rx-archived-v1';
  var K63 = {
    adj: ['تسوية مخزون', 'Stock adjustment'], adjundo: ['تراجع عن تسوية (سطر عكسي)', 'Adjustment undone (reverse line)'], price: ['تعديل سعر صنف', 'Item price changed'], iedit: ['تعديل بيانات صنف', 'Item data changed'],
    icreate: ['إنشاء صنف + رصيد افتتاحي', 'Item created + opening stock'], iarch: ['أرشفة صنف', 'Item archived'], irest: ['استرجاع صنف من الأرشيف', 'Item restored from archive'],
    recall: ['سحب تشغيلة', 'Lot recalled'], unrecall: ['إلغاء سحب تشغيلة', 'Lot recall cancelled'], lotexp: ['تعديل صلاحية تشغيلة', 'Lot expiry changed'],
    count: ['اعتماد جرد', 'Stock count committed'], impt: ['استيراد مخزون', 'Stock import'], expt: ['تصدير', 'Export'], iprint: ['طباعة باركود / ملصقات', 'Barcode / label print'], cname: ['تغيير اسم الصيدلي / المالك (الإعدادات)', 'Pharmacist / owner name changed (Settings)'], recv: ['استلام طلبية / قراءة فاتورة شراء', 'Order received / purchase invoice read'], ilim: ['تعديل حد تنبيه / مكان رف', 'Alert limit / shelf changed'], pset: ['تعديل بيانات الصيدلية (الإعدادات)', 'Pharmacy profile changed (Settings)'], crlimit: ['تغيير حد ائتمان عميل', 'Customer credit limit changed'], cntcancel: ['إلغاء جرد مفتوح', 'Open count cancelled'],
    pord: ['تجهيز طلب شراء من النواقص', 'Purchase order prepared from shortages'], merge: ['دمج صنفين مكررين', 'Duplicate items merged'], dupign: ['تجاهل مجموعة مكررة', 'Duplicate group ignored'], retsup: ['مرتجع للمورد', 'Return to supplier'], spay: ['سداد مورد', 'Supplier payment'], destroy: ['إتلاف تشغيلة', 'Lot destroyed'], clear: ['تخفيض تصفية', 'Clearance discount'], ctrl: ['تحديد صنف كمراقب', 'Marked controlled'], priceimp: ['تحديث أسعار بالاستيراد', 'Prices updated by import'], cat: ['تصنيف / مورد جماعي', 'Bulk category / supplier'], pdel: ['حذف / دمج مسودة طلبية', 'Purchase draft deleted / merged']
  };
  var INVK = Object.keys(K63).concat(['open']);
  Object.keys(K63).forEach(function (k) { KIND[k] = K63[k]; });
  /* R118 (Nova): money entered on the accounts screens leaves a line AND, when undone, an opposite line (never a silent edit) */
  Object.assign(KIND, { expcancel: ['إلغاء مصروف', 'Expense cancelled'], expcancelundo: ['تراجع عن إلغاء مصروف (سطر عكسي)', 'Expense cancellation undone (reverse line)'], cpay: ['سداد عميل', 'Customer payment'], cpayundo: ['تراجع عن سداد عميل (سطر عكسي)', 'Customer payment undone (reverse line)'], spayundo: ['تراجع عن سداد مورد (سطر عكسي)', 'Supplier payment undone (reverse line)'], expadd: ['مصروف من الدرج', 'Drawer expense'], expundo: ['تراجع عن مصروف (سطر عكسي)', 'Expense undone (reverse line)'], expaypay: ['صرف مصروف معتمد من الدرج', 'Approved expense paid from the drawer'], expaypayundo: ['تراجع عن صرف مصروف (سطر عكسي)', 'Expense payment undone (reverse line)'], suppdel: ['حذف مورد', 'Supplier removed'], custdel: ['حذف عميل مكرر', 'Duplicate customer removed'], custdelundo: ['تراجع عن حذف عميل مكرر', 'Duplicate customer removal undone'] });
  var FRESHAP = null; /* R90: the approver of the fresh approval that is running RIGHT NOW (a minute) is the one the log keeps */
  function apNow(sc) { // the approver of THIS scope (unverified when it is a typed name)
    if (FRESHAP && Date.now() - FRESHAP.t < 60000) return { n: FRESHAP.n, u: FRESHAP.u };
    try { if (mgrNow()) { var m = w.novaAuth.current(); return { n: String((m && (m.name || m.username)) || who()), u: false }; } } catch (e) {}
    var o = scGet(sc || 'products'); return o ? { n: o.ap, u: !!o.unv } : { n: '', u: false };
  }
  function nz(v) { return v == null || v === '' ? '—' : String(v); }
  var EVSIG = null;
  /* R134 (owner Nova 2): the SESSION approver — who opened the screen — is never replaced by the person who approved ONE action (a fresh approval, 60 s) */
  function sessAp(sc) { try { if (mgrNow()) { var m = w.novaAuth.current(); return { n: String((m && (m.name || m.username)) || who()), u: false }; } } catch (e) {} var o = scGet(sc || 'products'); return o ? { n: o.ap, u: !!o.unv } : { n: '', u: false }; }
  var SESSK = { spay: 1, spayundo: 1, cpay: 1, cpayundo: 1 }; /* money lines inside a session belong to the session approver, even a minute after someone else approved a different action */
  function ev(kind, x) {
    x = x || {}; var a = x.apx || (SESSK[kind] ? sessAp(x.scope) : apNow(x.scope)), at = Date.now(), by = x.by || who();
    if (x.apx) { try { var sa = sessAp(x.scope); if (sa.n && String(sa.n) !== String(x.apx.n)) x.note = (x.note ? x.note + ' — ' : '') + T('معتمد الجلسة: ', 'Session approver: ') + sa.n + (sa.u ? T(' (غير متحقق منه)', ' (not verified)') : ''); } catch (e) { /* the line is written without it */ } }
    var chg = x.chg || ((x.from != null || x.to != null) ? (x.field ? x.field + ': ' : '') + T('من «' + nz(x.from) + '» إلى «' + nz(x.to) + '»', 'from «' + nz(x.from) + '» to «' + nz(x.to) + '»') : '');
    if (x.key && x.from != null && x.to != null) { var sg = kind + '|' + x.key + '|' + String(x.from) + '|' + String(x.to); EVSIG = EVSIG || {}; if (EVSIG[sg] && at - EVSIG[sg] < 10000) return; EVSIG[sg] = at; } /* R92: ONE event per change — the stock layer's own line and a caller's explicit line for the same change (same item, same from→to, seconds apart) are the same event */
    record([kind, { r: x.item || '', by: by, ap: a.n, unv: a.u, why: x.why || '', chg: chg, key: x.key || '', note: x.note || '', a: x.amount }, at]);
    if (x.key) { try { var L = J(IEK, []); if (!Array.isArray(L)) L = []; L.push({ at: at, k: String(x.key), kind: kind, by: by, ap: a.n, unv: a.u, chg: chg, why: x.why || '', item: x.item || '' }); localStorage.setItem(IEK, JSON.stringify(L.slice(-5000))); } catch (e) {} }
  }
  function itemEvents(key) { var L = J(IEK, []), fx = fxMap(); return (Array.isArray(L) ? L : []).filter(function (r) { return r && String(r.k) === String(key); }).map(function (r) { var f = r.kind === 'pcost' ? fx[new Date(Number(r.at) || 0).toISOString()] : null; return f ? Object.assign({}, r, { fix: { ok: f.ok, by: f.by, at: f.at } }) : r; }); } /* R96: the original line is returned byte-for-byte; the correction rides beside it as «fix» so the movement list can strike the old text and show the right «before» */
  function toast63(m) { try { if (typeof w.showToast === 'function') w.showToast(m); else if (typeof w.novaToast === 'function') w.novaToast(m); } catch (e) {} }
  function shiftOk() { var SR = w.novaShiftReady && w.novaShiftReady(); if (SR && !SR.ok) { toast63(T('مفيش وردية مفتوحة باسم الكاشير: افتح الوردية الأول وبعدين نفّذ الحركة (طلب أو استلام أو تعديل مخزون).', 'No open shift with the cashier name: open the shift first, then run the action (order, receiving or stock change).')); return false; } return true; }
  function whyAsk(o) { // a short written reason (never for a discount): resolves the trimmed text, or null when cancelled
    o = o || {};
    return new Promise(function (res) {
      if ($('nxWhy')) { res(null); return; }
      var prev = d.activeElement, ov = d.createElement('div'); ov.id = 'nxWhy'; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true'); ov.setAttribute('aria-labelledby', 'nxWhyT'); ov.dir = en() ? 'ltr' : 'rtl';
      ov.style.cssText = 'position:fixed;inset:0;z-index:100001;background:#0b0e12;display:flex;align-items:center;justify-content:center;padding:16px';
      var inp = 'width:100%;min-height:44px;padding:6px 10px;background:#14181d;color:#e8eef3;border:1px solid #343b44;border-radius:8px;box-sizing:border-box;font:600 15px Cairo,sans-serif';
      var pre = (o.presets || []).map(function (p) { return '<button type="button" data-nx-pre style="min-height:36px;padding:0 12px;border:1px solid #343b44;border-radius:999px;background:#232a33;color:#e8eef3;font:600 14px Cairo,sans-serif;cursor:pointer">' + E(p) + '</button>'; }).join('');
      ov.innerHTML = '<form novalidate style="background:#1b2027;color:#e8eef3;border:1px solid #343b44;border-radius:12px;padding:16px;width:100%;max-width:440px;max-height:90vh;overflow:auto"><h3 id="nxWhyT" style="margin:0 0 8px;font-size:17px">' + E(o.title || T('اكتب السبب', 'Write the reason')) + '</h3>'
        + '<p style="margin:0 0 8px;font-size:16px;line-height:1.7;white-space:pre-line;color:#f1f5f9">' + E(o.msg || '') + '</p>'
        + '<label for="nxWhyIn" style="display:block;margin:6px 0 4px;font-size:14px;font-weight:700;color:#dbe3ea">' + E(o.label || T('السبب (لازم يتكتب)', 'Reason (required)')) + '</label><input id="nxWhyIn" autocomplete="off" maxlength="120" style="' + inp + '">'
        + (pre ? '<div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:8px">' + pre + '</div>' : '') + '<div data-nx-err role="alert" style="color:#ff9b9b;font-size:13px;min-height:18px;margin:6px 0"></div>'
        + '<div style="display:flex;gap:8px"><button type="submit" class="btn btn-primary" style="flex:1;min-height:44px">' + E(o.ok || T('تأكيد', 'Confirm')) + '</button><button type="button" class="btn btn-secondary" data-nx-no style="min-height:44px">' + T('إلغاء', 'Cancel') + '</button></div></form>';
      d.body.appendChild(ov);
      var done = false, inEl = ov.querySelector('#nxWhyIn'), er = ov.querySelector('[data-nx-err]');
      function fin(v) { if (done) return; done = true; d.removeEventListener('keydown', onK, true); if (ov.parentNode) ov.parentNode.removeChild(ov); try { if (prev && prev.focus) prev.focus(); } catch (e) {} res(v); }
      function onK(e) { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); fin(null); } else if (e.key === 'Tab') { var f = [].slice.call(ov.querySelectorAll('input,button')); var i = f.indexOf(d.activeElement); if (e.shiftKey && i <= 0) { e.preventDefault(); f[f.length - 1].focus(); } else if (!e.shiftKey && (i === -1 || i === f.length - 1)) { e.preventDefault(); f[0].focus(); } } }
      d.addEventListener('keydown', onK, true);
      ov.addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('[data-nx-pre]'); if (b) { var cur = inEl.value.trim(), pt = b.textContent, isP = [].some.call(ov.querySelectorAll('[data-nx-pre]'), function (x) { return x.textContent === cur; }); /* R80 (Nova #7): a chip never erases typed text — it is added after it */ if (!cur || isP) inEl.value = pt; else if (cur.indexOf(pt) < 0) inEl.value = (cur + ' — ' + pt).slice(0, 120); inEl.focus(); er.textContent = ''; } else if (e.target.closest('[data-nx-no]')) fin(null); });
      ov.firstChild.addEventListener('submit', function (e) { e.preventDefault(); e.stopPropagation(); var v = String(inEl.value || '').trim(); if (v.length < (o.min || 3)) { er.textContent = T('اكتب السبب (3 حروف على الأقل)', 'Write the reason (at least 3 characters)'); inEl.focus(); return; } fin(v); });
      setTimeout(function () { inEl.focus(); }, 0);
    });
  }
  /* one stock action: needs an open shift, the STOCK door's approval (its own 10 minutes) and a written reason */
  function act63(o) { // o = {scope, title, msg, label, presets, ok, noWhy}
    var sc = o.scope || 'products';
    if (!shiftOk()) return Promise.resolve(null);
    return (blind(sc) ? askOwner(LB[sc], 0, sc) : Promise.resolve(true)).then(function (ok) {
      if (!ok) return null;
      if (o.fresh) { /* R68: an action that changes many records asks for its own approval at the moment it runs, even when the page approval is still alive; who approved it is what the log keeps */
        if (!w.novaSaleApproval) return null;
        return w.novaSaleApproval.request({ title: o.title, message: (o.msg || '') + '\n' + T('اعتماد منفصل لتنفيذ العملية دي، بغض النظر عن اعتماد الشاشة.', 'A separate approval to run this action, apart from the page approval.') }).then(function (ap) { if (!ap) return null; FRESHAP = { n: ap.approvedBy, u: !!ap.unverified, t: Date.now(), at: ap.at }; return { why: '', ap: { n: ap.approvedBy, u: !!ap.unverified }, fresh: 1 }; });
      }
      if (o.noWhy) return { why: '', ap: apNow(sc) };
      return whyAsk({ title: o.title, msg: o.msg, label: o.label, presets: o.presets, ok: o.ok }).then(function (why) { return why == null ? null : { why: why, ap: apNow(sc) }; });
    });
  }
  /* archive: the item leaves the sale search and the stock list, its history stays, and it comes back from the «مؤرشف» list with an approval + a reason */
  function archList() { var a = J(ARK, []); return Array.isArray(a) ? a : []; }
  /* R71 (Nova #1): the archive never holds the same barcode twice (older duplicates of a re-created item collapse into the newest record), a manual restore is remembered so nothing archives it again by itself, and the preview seeds never re-create an archived item */
  var KEEPK = 'nova-rx-arch-keep-v1';
  function keepList() { var a = J(KEEPK, []); return Array.isArray(a) ? a : []; }
  function isKept(p) { if (!p) return false; var L = keepList(), id = String(p.id == null ? '' : p.id), bc = String(p.barcode || ''), nm = String(p.name || ''); return L.some(function (r) { return r && ((r.i && id && String(r.i) === id) || (bc && r.n && String(r.b) === bc && String(r.n) === nm)); }); } /* R72: a restore is remembered for THAT item (its id, or its barcode together with its name) — never for every copy that shares a barcode or a name */
  function archDedupe() { var L = archList(), seen = {}, out = [], ch = false; L.forEach(function (r) { var k = r && r.barcode ? 'b' + r.barcode : (r ? 'i' + r.id : ''); if (!r || (k && seen[k])) { ch = true; return; } if (k) seen[k] = 1; out.push(r); }); if (ch) { try { localStorage.setItem(ARK, JSON.stringify(out)); } catch (e) { /* kept */ } } return out; }
  w.__nxKept = isKept; w.__nxArchBc = function (bc, nm) { var b = String(bc || ''); return archList().some(function (r) { return r && ((b && String(r.barcode) === b) || (nm && String(r.name) === String(nm) && !b)); }); };
  function dropCustom(ids) { if (!ids.length) return; try { var cu = J('nova-rx-custom-items-v1', []); if (Array.isArray(cu)) { var m = {}; ids.forEach(function (x) { m[String(x)] = 1; }); var nu = cu.filter(function (x) { return !(x && m[String(x.id)]); }); if (nu.length !== cu.length) localStorage.setItem('nova-rx-custom-items-v1', JSON.stringify(nu)); } } catch (e) { /* kept */ } }
  var LASTSWEEP = { arch: 0, dup: 0 };
  function archApply() {
    var P = w.NOVA_DEMO && w.NOVA_DEMO.products, L = archList(); if (!P || !L.length) return 0;
    var ids = {}, bcs = {}, n = 0, i, gone = []; L.forEach(function (r) { ids[String(r.id)] = 1; if (r.barcode) bcs[String(r.barcode)] = 1; });
    for (i = P.length - 1; i >= 0; i--) if (P[i] && ((P[i].id != null && ids[String(P[i].id)]) || (P[i].barcode && bcs[String(P[i].barcode)] && /\[\s*(اختبار|تجريبي)|صنف اختبار|(^|\s)تجريبي(\s|$)|فحص\s*\d+/.test(String(P[i].name || '')) && !isKept(P[i])))) { gone.push(P[i].id); P.splice(i, 1); n++; }
    dropCustom(gone); return n;
  }
  /* R72 (Nova #1): the same barcode never lives twice among the ACTIVE test items — one copy is kept (the restored one first), the others are merged away and counted */
  var TESTRE = /\[\s*(اختبار|تجريبي)|صنف اختبار|(^|\s)تجريبي(\s|$)|فحص\s*\d+/;
  w.__nxTestName = function (p) { return !!(p && TESTRE.test(String(p.name || ''))); }; /* R73: lets the stock screen count a manually restored test item for the bulk-archive button */
  function dedupeActive() {
    var P = w.NOVA_DEMO && w.NOVA_DEMO.products; if (!P) return 0; var seen = {}, drop = [], i, p, k;
    for (i = 0; i < P.length; i++) { p = P[i]; if (!p || !p.barcode || !TESTRE.test(String(p.name || ''))) continue; k = String(p.barcode); if (!seen[k]) seen[k] = p; else if (isKept(p) && !isKept(seen[k])) { drop.push(seen[k]); seen[k] = p; } else drop.push(p); }
    if (!drop.length) return 0; var ids = [], m = new Set(drop); drop.forEach(function (x) { ids.push(x.id); }); for (i = P.length - 1; i >= 0; i--) if (m.has(P[i])) P.splice(i, 1); dropCustom(ids); LASTSWEEP.dup += drop.length; return drop.length;
  }
  w.__nxDedupe = function () { var a = archApply(), b = dedupeActive(); if (a || b) catEvent(); return a + b; };
  function catEvent() { try { w.dispatchEvent(new CustomEvent('nova-catalog')); } catch (e) {} }
  function archiveItem(p, key, why) {
    var L = archDedupe(); if (!p || p.id == null) return false; if (L.some(function (r) { return String(r.id) === String(p.id) || (p.barcode && String(r.barcode) === String(p.barcode)); })) { /* R72: the barcode is ALREADY archived — this active copy is a duplicate: it is merged away (the archive record stays the single one) and reported as «دمج», never as a silent zero */ var PP = w.NOVA_DEMO && w.NOVA_DEMO.products, ix = PP ? PP.indexOf(p) : -1; if (ix >= 0) { PP.splice(ix, 1); dropCustom([p.id]); LASTSWEEP.dup++; catEvent(); return 'dup'; } archApply(); return false; }
    var a = apNow('products'), snap; try { snap = JSON.parse(JSON.stringify(p)); } catch (e) { return false; }
    L.unshift({ id: String(p.id), key: String(key || ''), name: String(p.name || ''), barcode: String(p.barcode || ''), price: p.price, at: Date.now(), by: who(), ap: a.n, unv: a.u, why: why, p: snap });
    try { localStorage.setItem(ARK, JSON.stringify(L)); } catch (e) { return false; }
    try { var kl = keepList(), k2 = kl.filter(function (r) { return !(r && ((r.i && String(r.i) === String(p.id)) || (p.barcode && r.n && String(r.b) === String(p.barcode) && String(r.n) === String(p.name || '')))); }); if (k2.length !== kl.length) localStorage.setItem(KEEPK, JSON.stringify(k2)); } catch (e) { /* kept */ } /* R73: archiving a restored item again ends its «restored» exemption, so a later copy with the same barcode and name is auto-archived like any new test item */
    archApply(); ev('iarch', { item: p.name, key: key, why: why, chg: T('اتشال من البيع وقائمة المخزون — السجل محفوظ', 'Removed from sale and the stock list — history kept') }); catEvent(); return true;
  }
  function restoreItem(id, why) {
    var L = archList(), i, rec = null, P = w.NOVA_DEMO && w.NOVA_DEMO.products;
    for (i = 0; i < L.length; i++) if (String(L[i].id) === String(id)) { rec = L[i]; L.splice(i, 1); break; }
    if (!rec || !P) return false;
    try { localStorage.setItem(ARK, JSON.stringify(L)); var kp = keepList(); kp.push({ i: String(rec.id), b: String(rec.barcode || ''), n: String(rec.name || ''), at: Date.now() }); localStorage.setItem(KEEPK, JSON.stringify(kp.slice(-500))); } catch (e) { return false; }
    if (!P.some(function (p) { return p && String(p.id) === String(rec.id); })) P.push(rec.p);
    /* R72: archiving drops the item's entry from the custom-items store (so it is never re-created); a restore puts it back, otherwise it would vanish at the next load */
    try { if (rec.p && rec.p.custom) { var cu = J('nova-rx-custom-items-v1', []); if (!Array.isArray(cu)) cu = []; if (!cu.some(function (x) { return x && String(x.id) === String(rec.id); })) { cu.push(rec.p); localStorage.setItem('nova-rx-custom-items-v1', JSON.stringify(cu)); } } } catch (e) { /* kept */ }
    ev('irest', { item: rec.name, key: rec.key, why: why, chg: T('رجع للبيع وقائمة المخزون', 'Back on sale and in the stock list') }); catEvent(); return true;
  }
  var arSig = '';
  function archPass() { var P = w.NOVA_DEMO && w.NOVA_DEMO.products; if (!P) return; var sg = P.length + '|' + (P[0] && P[0].id) + '|' + (P[P.length - 1] && P[P.length - 1].id); if (sg === arSig) return; archDedupe(); archApply(); dedupeActive(); arSig = P.length + '|' + (P[0] && P[0].id) + '|' + (P[P.length - 1] && P[P.length - 1].id); }
  w.addEventListener('nova-catalog', function () { if (archApply() || dedupeActive()) arSig = ''; });
  /* the FIRST owner account is never created from a cashier session: a name-only approval proves nobody */
  var FIRSTMSG = ['إنشاء أول حساب (المالك) مقفول من هنا: اعتماد بالاسم بس مش دليل إنك المالك. أول حساب بيتفعّل من المالك نفسه بعد ما نعتمد طريقة التحقق (مفيش إنشاء حسابات بالاسم).', 'Creating the first (owner) account is locked here: a typed name proves nothing. The first account is enabled by the owner once the verification method is approved.'];
  function firstLock() {
    var A = w.novaAuth; if (!A || A.__nx63 || typeof A.createAccount !== 'function') return; A.__nx63 = 1;
    var oc = A.createAccount; try { A.createAccount = function () { if (!A.hasAccounts()) throw new Error(T(FIRSTMSG[0], FIRSTMSG[1])); return oc.apply(A, arguments); }; } catch (e) {}
  }
  function firstPass() { /* R64: the form for the FIRST (owner) account is not drawn at all from a name-approved session: the Settings text is replaced by the explanation, the quick-start wizard step loses its fields */
    firstLock(); var A = w.novaAuth; if (!A || A.hasAccounts()) return;
    var nf = $('novaNewForm'); if (nf) { var dt = nf.closest('details') || nf; dt.remove(); }
    [].forEach.call(d.querySelectorAll('p'), function (q) { if (q.id !== 'nxFirstLock' && /أول حساب يُنشأ يصبح المالك|first one created becomes the owner/i.test(q.textContent)) { q.id = 'nxFirstLock'; q.setAttribute('role', 'note'); q.textContent = T(FIRSTMSG[0], FIRSTMSG[1]); q.style.cssText = 'margin:6px 0;padding:10px 12px;border:1px solid #c9a54a;border-radius:10px;background:#fff7e6;color:#5c3b00;font:600 14px/1.6 Cairo,sans-serif;max-width:420px'; } });
    var qs = $('novaQsStep2Ok'); if (qs) { var s2 = qs.closest('[data-qs-step]') || qs.parentNode; [].forEach.call(s2.querySelectorAll('#novaQsAdminName,#novaQsAdminPw,label[for=novaQsAdminName],label[for=novaQsAdminPw],#novaQsStep2Ok'), function (n) { n.remove(); }); if (!$('nxQsLock')) { var m = d.createElement('p'); m.id = 'nxQsLock'; m.setAttribute('role', 'note'); m.textContent = T(FIRSTMSG[0], FIRSTMSG[1]); m.style.cssText = 'margin:6px 0;padding:10px 12px;border:1px solid #c9a54a;border-radius:10px;background:#fff7e6;color:#5c3b00;font:600 14px/1.6 Cairo,sans-serif'; s2.insertBefore(m, s2.firstChild); } }
  }
  /* the pharmacy profile (name / owner-cashier name / branch…) is edited in Settings: every changed field is logged old -> new under the settings approval */
  d.addEventListener('click', function (e) {
    var b = e.target && e.target.closest && e.target.closest('#novaProfSave,#novaProfReset'); if (!b || !w.novaPharmacyProfile || !w.novaPharmacyProfile.get) return;
    var old; try { old = JSON.parse(JSON.stringify(w.novaPharmacyProfile.get())); } catch (x) { return; }
    var LBL = { name: 'اسم الصيدلية', owner: 'اسم الصيدلي / المالك', branch: 'الفرع', phone: 'التليفون', taxId: 'الرقم الضريبي', address: 'العنوان', receiptFooter: 'ذيل الإيصال' };
    setTimeout(function () { try { var nw = w.novaPharmacyProfile.get(); Object.keys(LBL).forEach(function (k) { if (String(old[k] || '') !== String(nw[k] || '')) ev(k === 'owner' ? 'cname' : 'pset', { item: T('الإعدادات', 'Settings'), field: LBL[k], from: old[k], to: nw[k], scope: 'settings' }); }); } catch (y) {} }, 120);
  }, true);
  /* R64 (Nova): the item data door is closed at the DATA layer. Whatever screen calls novaCatalogApi.updateItem, a change of name / barcode / price / pack / category is refused unless the stock approval is live AND a written reason was just taken (K.allowEdit); every accepted change writes one log line + one movement line per field (old → new, reason, cashier, approver). */
  var EDITTOK = null, EDF = [['name', 'الاسم', 'iedit'], ['barcode', 'الباركود', 'iedit'], ['price', 'السعر', 'price'], ['pack', 'العبوة', 'iedit'], ['category', 'التصنيف', 'iedit']];
  function edVal(f, v) { return f === 'price' ? (Number(v) || 0).toFixed(2) : String(v == null ? '' : v).trim(); }
  function edGuard() {
    var api = w.novaCatalogApi; if (!api || typeof api.updateItem !== 'function' || api.updateItem.__nx64) return;
    var o = api.updateItem;
    var g = function (key, patch) {
      var tok = EDITTOK; EDITTOK = null;
      var qk = String(key == null ? '' : key).trim(), prods = (w.NOVA_DEMO && w.NOVA_DEMO.products) || [], pr = null, i;
      for (i = 0; i < prods.length; i++) if (prods[i] && (String(prods[i].id) === qk || String(prods[i].barcode) === qk)) { pr = prods[i]; break; }
      var pt = patch && typeof patch === 'object' ? patch : {}, chs = [];
      if (pr) EDF.forEach(function (f) { if (pt[f[0]] === undefined) return; var a = edVal(f[0], pr[f[0]]), b = edVal(f[0], pt[f[0]]); if (a !== b) chs.push({ k: f[2], l: f[1], a: a, b: b }); });
      var before = {}; if (pr) EDF.forEach(function (f) { before[f[0]] = pr[f[0]]; });
      if (chs.length && !(tok && tok.why && Date.now() - tok.at < 60000 && !blind('products'))) return { ok: false, error: 'reason', message: T('تعديل بيانات الصنف محتاج اعتماد المخزون وسبب مكتوب. ما اتغيرش حاجة.', 'Changing item data needs the stock approval and a written reason. Nothing was changed.') };
      if (chs.some(function (c) { return c.k === 'price'; }) && !(tok.fresh && FRESHAP && Date.now() - FRESHAP.t < 60000)) return { ok: false, error: 'fresh', message: T('تغيير سعر البيع محتاج اعتماد طازج لحظة الحفظ من شخص غير الكاشير. السعر ما اتغيرش.', 'A selling-price change needs a fresh approval at the moment of saving, from someone other than the cashier. The price was not changed.') };
      var res = o.apply(this, arguments);
      try { if (res && res.ok && chs.length) { var it = res.item || pr || {}, nk = w.novaStock && w.novaStock.keyOf ? w.novaStock.keyOf(it) : String(it.barcode || it.id || ''); chs.forEach(function (c) { ev(c.k, { item: it.name || '', key: nk, field: c.l, from: c.a, to: c.b, why: tok.why }); }); } } catch (e) {}
      return res;
    };
    g.__nx64 = 1; api.updateItem = g;
  }
  var RCTOK = null;
  function rcGuard() { /* R64 (Nova): a lot recall / un-recall without the stock approval and a written reason is refused by the stock layer itself */
    var st = w.novaStock; if (!st) return;
    ['recallLot', 'unrecallLot'].forEach(function (fn) {
      if (typeof st[fn] !== 'function' || st[fn].__nx64) return;
      var o = st[fn], g = function () { var tok = RCTOK; RCTOK = null; if (!(tok && tok.why && Date.now() - tok.at < 60000 && !blind('products'))) return { ok: false, error: 'reason', message: T('سحب التشغيلة (وإلغاء السحب) محتاج اعتماد المخزون وسبب مكتوب.', 'A lot recall (or its cancel) needs the stock approval and a written reason.') }; return o.apply(this, arguments); };
      g.__nx64 = 1; st[fn] = g;
    });
  }
  setInterval(function () { edGuard(); rcGuard(); }, 400); edGuard(); rcGuard();
  Object.assign(w.__nxK, { allowRecall: function (why) { RCTOK = { why: String(why || '').trim(), at: Date.now() }; }, allowEdit: function (why, fresh) { EDITTOK = { why: String(why || '').trim(), at: Date.now(), fresh: !!fresh && !!FRESHAP && Date.now() - FRESHAP.t < 60000 }; }, fresh: function (o) { o = o || {}; o.fresh = true; return act63(o); }, door: function (sc) { return askOwner(LB[sc], 0, sc); }, ev: ev, why: whyAsk, act: act63, shiftOk: shiftOk, apOf: sessAp, itemEvents: itemEvents, archive: archiveItem, restore: restoreItem, archived: archList, openLog: openLog, INVK: INVK, toast: toast63 });

  /* ---------- R90: cancel a RECEIVED invoice (fresh approval + a written reason; stock and the selling price go back; never twice) ---------- */
  KIND.pcost = KIND.pcost || ['تعديل سعر شراء (الكتالوج)', 'Purchase price (catalog) changed']; KIND.pcostfix = ['تصحيح سطر سعر شراء', 'Purchase-price line corrected']; KIND.supnew = ['إنشاء مورد جديد', 'New supplier created']; KIND.supdel = ['حذف مورد', 'Supplier removed']; KIND.supfix = ['مطابقة رصيد مورد', 'Supplier balance reconciled']; KIND.pcost = ['إدخال سعر شراء', 'Purchase price entered'];
  var SUPNEW = 'nova-rx-supplier-new-v1', PCOST = 'nova-rx-purchase-cost-v1';
  function reconcileSupplier(o) { /* R94 (Nova): bring a supplier's balance in line with its REAL invoices — an invoice that was cancelled (receipt marked cancelled) but is still standing in the account (old cancels from before R93) gets its reversal; nothing else is touched: no payment, no good invoice, no manual invoice, no rewrite. Fresh approval from another person, before / after + reason in the log; already matching → says so, no change, no approval. */
    o = o || {}; var id = String(o.id || ''), done = function (r) { return Promise.resolve(r); };
    var a0 = acctRaw(), sup = a0 && a0.suppliers && a0.suppliers[id];
    if (!sup || !w.NovaSupplierAccounts) return done({ ok: false, code: 'missing', msg: T('المورد ده مش موجود في الحسابات.', 'This supplier is not in the accounts.') });
    var nm = String(sup.name || o.name || id), AC = w.NovaSupplierAccounts.createSupplierAccounts(localStorage, ACCT), stale = [], held = [];
    rcptRows().forEach(function (r) { if (!r || !r.cancelled) return; var im = invMoveOf(r.id); if (!im || String(im.supplierId) !== id || im.reversed) return; if (im.paid > 0.004) held.push({ inv: r.invoice, amount: im.amount }); else stale.push({ id: r.id, inv: r.invoice, amount: im.amount }); });
    var before = AC.balance(id), fix = stale.reduce(function (t, x) { return t + x.amount; }, 0), f2 = function (n) { return (Math.round(n * 100) / 100).toFixed(2); };
    if (!stale.length) return done({ ok: true, changed: false, before: before, after: before, msg: T('رصيد «' + nm + '» مطابق لفواتيره الفعلية (' + f2(before) + ' ج.م) — مفيش تغيير.', 'The balance of «' + nm + '» already matches its real invoices (' + f2(before) + ') — no change.') + (held.length ? T(' (فيه فاتورة ملغية عليها سداد: ' + held.map(function (x) { return x.inv; }).join('، ') + ' — اعكس السداد الأول.)', '') : '') });
    var list = stale.map(function (x) { return x.inv + ' (' + f2(x.amount) + ')'; }).join('، ');
    return act63({ scope: 'reports', fresh: true, title: T('اعتماد طازج لمطابقة رصيد مورد', 'Fresh approval to reconcile a supplier balance'), msg: T('مطابقة رصيد «' + nm + '» من فواتيره الفعلية: فيه ' + stale.length + (stale.length === 1 ? ' فاتورة ملغية' : ' فواتير ملغية') + ' لسه محسوبة على المورد.\nمفيش سداد ولا فاتورة سليمة بتتلمس. الأرقام بتظهر بعد الاعتماد.', 'Reconcile «' + nm + '» from its real invoices: ' + stale.length + ' cancelled invoice(s) still counted. The figures are shown after the approval.') }).then(function (a) {
      if (!a) return { ok: false, code: 'declined', msg: T('الرصيد ما اتغيرش: الاعتماد اتلغى أو اسم المعتمد هو اسم الكاشير.', 'Not changed: the approval was declined.') };
      var why = T('فواتير ملغية لسه محسوبة على المورد: ' + list, 'Cancelled invoices still counted: ' + list);
      try { stale.forEach(function (x) { AC.reverse(x.id, T('مطابقة الرصيد: الفاتورة ', 'Balance reconcile: invoice ') + x.inv + T(' ملغية', ' is cancelled')); }); } catch (e) { return { ok: false, code: 'save', msg: T('تعذرت المطابقة وما اتغيرش حاجة تامة — راجع كشف الحساب.', 'Reconcile failed — check the statement.') }; }
      var after = AC.balance(id);
      ev('supfix', { item: nm, scope: 'reports', apx: a.ap, why: why, amount: fix, chg: T('رصيد المورد من ' + f2(before) + ' إلى ' + f2(after) + ' ج.م (نقص ' + f2(fix) + ') — مطابقة من الفواتير الفعلية', 'Supplier balance from ' + f2(before) + ' to ' + f2(after) + ' — reconciled from real invoices') });
      return { ok: true, changed: true, before: before, after: after, delta: fix, msg: T('اتطابق رصيد «' + nm + '»: من ' + f2(before) + ' إلى ' + f2(after) + ' ج.م (نقص ' + f2(fix) + ') — اعتمده ' + a.ap.n + '.', 'Balance of «' + nm + '» reconciled: ' + f2(before) + ' → ' + f2(after)) };
    });
  }
  function removeSupplier(o) { /* R93 (Nova): a supplier with a ZERO balance, no invoices (not even cancelled ones) and no purchase orders can be removed — with a fresh approval from someone other than the cashier, logged who / who approved. Any other supplier stays and the screen says why. */
    o = o || {}; var P = w.__novaSupplierProvider, id = String(o.id || ''), fail = function (code, msg) { return Promise.resolve({ ok: false, code: code, msg: msg }); };
    if (!P || typeof P.suppliers !== 'function') return fail('unavailable', T('حذف المورد مش متاح دلوقتي. أعد تحميل الصفحة.', 'Removing a supplier is not available. Reload the page.'));
    var sup = (P.suppliers() || []).filter(function (x) { return String(x.id) === id; })[0];
    if (!sup) return fail('missing', T('المورد ده مش موجود (يمكن اتشال قبل كده).', 'This supplier no longer exists.'));
    var nm = String(sup.name), low = nm.trim().toLowerCase(), why = [], bal = 0;
    try { var A = acctRaw(); if (A && A.suppliers && A.suppliers[id]) bal = w.NovaSupplierAccounts.createSupplierAccounts(localStorage, ACCT).balance(id); } catch (e) { bal = 0; }
    if (bal > 0.004) why.push(T('عليه رصيد ' + bal.toFixed(2) + ' ج.م', 'it has a balance of ' + bal.toFixed(2)));
    var mv = supMoves(id), rc = rcptRows().filter(function (r) { return r && String(r.supplier || '').trim().toLowerCase() === low; }).length;
    var pos = J('nova.purchase.orders', []); pos = (Array.isArray(pos) ? pos : []).filter(function (p) { return p && String(p.supplier || '').trim().toLowerCase() === low; }).length;
    if (mv > 0 || rc > 0) why.push(T('له فواتير على حسابه (' + Math.max(mv, rc) + ')، حتى لو اتلغت', 'it has invoices on record (' + Math.max(mv, rc) + '), even cancelled ones'));
    if (pos > 0) why.push(T('له طلبيات شراء (' + pos + ')', 'it has purchase orders (' + pos + ')'));
    if (why.length) return fail('has-history', T('المورد «' + nm + '» ما ينفعش يتشال: ' + why.join(' · ') + '. اللي بيتشال: مورد رصيده صفر وملوش أي فواتير ولا طلبيات.', 'Supplier «' + nm + '» cannot be removed: ' + why.join(' · ')));
    return act63({ scope: 'reports', fresh: true, title: T('اعتماد طازج لحذف مورد', 'Fresh approval to remove a supplier'), msg: T('حذف المورد «' + nm + '» (رصيده صفر وملوش فواتير ولا طلبيات).\nبيتسجل مين حذفه ومين اعتمده وإمتى.', 'Remove supplier «' + nm + '» (zero balance, no invoices).') }).then(function (a) {
      if (!a) return { ok: false, code: 'declined', msg: T('المورد ما اتشالش: الاعتماد اتلغى أو اسم المعتمد هو اسم الكاشير.', 'Not removed: the approval was declined.') };
      try { var RG = J('nova-rx-suppliers-v1', []), hit = false; (Array.isArray(RG) ? RG : []).forEach(function (x) { if (x && String(x.id) === id && !x.archived) { x.archived = true; x.archivedBy = who(); x.archivedAp = a.ap.n; x.archivedAt = Date.now(); hit = true; } }); if (!hit) throw new Error('unknown'); localStorage.setItem('nova-rx-suppliers-v1', JSON.stringify(RG)); } catch (e) { return { ok: false, code: 'save', msg: T('تعذر حذف المورد. ما اتغيرش حاجة.', 'Could not remove the supplier.') }; }
      try { var L = J(SUPNEW, []); if (Array.isArray(L)) localStorage.setItem(SUPNEW, JSON.stringify(L.filter(function (x) { return x && String(x.name || '').trim().toLowerCase() !== low; }))); } catch (e2) { /* kept */ }
      ev('supdel', { item: nm, scope: 'reports', apx: a.ap, chg: T('مورد اتشال (رصيده صفر وملوش فواتير ولا طلبيات) — حذفه ' + who() + ' · اعتمده ' + a.ap.n, 'Supplier removed — by ' + who() + ' · approved by ' + a.ap.n) });
      return { ok: true, name: nm, by: who(), ap: a.ap.n, msg: T('اتشال المورد «' + nm + '» — حذفه ' + who() + ' · اعتمده ' + a.ap.n + '.', 'Supplier removed.') };
    });
  }
  function newSupplier(o) { /* R91: a supplier typed in «+ مورد جديد» is created only after a FRESH approval from someone other than the cashier; who created it, who approved it and when are kept and shown on its first invoice */
    o = o || {}; var n = String(o.name || '').trim().replace(/\s+/g, ' ');
    if (!n) return Promise.resolve(null);
    return act63({ scope: 'receiving', fresh: true, title: T('اعتماد طازج لإنشاء مورد جديد', 'Fresh approval to create a new supplier'), msg: T('مورد جديد: «' + n + '»\nبيتسجل مين أنشأه ومين اعتمده وإمتى، ويظهر في أول فاتورة منه.', 'New supplier: «' + n + '»') }).then(function (a) {
      if (!a) return null;
      var rec = { name: n, by: who(), ap: a.ap.n, unv: !!a.ap.u, at: new Date().toISOString() }, L = J(SUPNEW, []); if (!Array.isArray(L)) L = [];
      L = L.filter(function (x) { return x && x.name !== n; }); L.push(rec);
      try { localStorage.setItem(SUPNEW, JSON.stringify(L.slice(-300))); } catch (e) {}
      try { var PV = w.__novaSupplierProvider; if (PV && PV.addSupplier && !(PV.suppliers() || []).some(function (x) { return String(x && x.name || '').trim().toLowerCase() === n.toLowerCase(); })) PV.addSupplier({ name: n }); } catch (e1) { /* the supplier record above is kept either way */ } /* R92: a registered supplier is in «الحسابات ← الموردين» at once, balance 0.00, even before its first invoice */
      ev('supnew', { item: n, scope: 'receiving', apx: a.ap, chg: T('مورد جديد — أنشأه ' + rec.by + ' · اعتمده ' + rec.ap, 'New supplier — by ' + rec.by + ' · approved by ' + rec.ap) });
      return rec;
    });
  }
  function costEntry(o) { /* R91: a purchase price typed from the order row (an item with none) — fresh approval, logged who / when */
    o = o || {}; var c = Math.round((Number(o.cost) || 0) * 100) / 100, k = String(o.key || '');
    if (!k || !(c > 0) || c > 100000) return Promise.resolve({ ok: false, code: 'bad', msg: T('اكتب سعر شراء أكبر من صفر.', 'Enter a purchase price above zero.') });
    return act63({ scope: 'purch', fresh: true, title: T('اعتماد طازج لتسجيل سعر شراء', 'Fresh approval to enter a purchase price'), msg: '«' + (o.name || k) + '»\n' + T('سعر الشراء: ', 'Purchase price: ') + c.toFixed(2) + T(' ج.م\nبيتسجل مين كتبه ومين اعتمده وإمتى.', ' EGP') }).then(function (a) {
      if (!a) return { ok: false, code: 'declined', msg: T('السعر ما اتسجلش: الاعتماد اتلغى أو اسم المعتمد هو اسم الكاشير.', 'Not saved: the approval was declined.') };
      var m = J(PCOST, {}); if (!m || typeof m !== 'object' || Array.isArray(m)) m = {};
      var prevR = m[k], prev = prevR && Number(prevR.cost) > 0 ? Number(prevR.cost) : (o.from != null && isFinite(Number(o.from)) && Number(o.from) > 0 ? Math.round(Number(o.from) * 100) / 100 : null); /* R92: before = the last approved entry, else the catalog value the row had */
      var rec = { cost: c, prev: prev, by: who(), ap: a.ap.n, unv: !!a.ap.u, at: new Date().toISOString(), name: o.name || '' }; m[k] = rec;
      try { localStorage.setItem(PCOST, JSON.stringify(m)); } catch (e) { return { ok: false, code: 'save', msg: T('تعذر الحفظ.', 'Could not save.') }; }
      ev('pcost', { item: o.name || k, key: k, scope: 'purch', apx: a.ap, from: prev == null ? T('غير مسجّل', 'Not recorded') : prev.toFixed(2), to: c.toFixed(2), field: T('سعر الشراء (الكتالوج)', 'Purchase price (catalog)') });
      return { ok: true, rec: rec };
    });
  }
  /* R93: the supplier ledger side of a received invoice (nova.supplierAccounts): read-only helpers for the cancel and the supplier removal */
  var ACCT = 'nova.supplierAccounts';
  function acctRaw() { try { var x = JSON.parse(localStorage.getItem(ACCT) || 'null'); return x && Array.isArray(x.moves) && x.suppliers ? x : null; } catch (e) { return null; } }
  function revOf(a, id) { return a.moves.some(function (x) { return x && x.type === 'reversal' && x.target === id; }); }
  function invMoveOf(id) { /* the ledger invoice made for a receipt: its amount, its supplier, whether it is already reversed and how much of it was paid / credited */
    var a = acctRaw(); if (!a) return null; var m = a.moves.filter(function (x) { return x && x.type === 'invoice' && x.id === String(id); })[0]; if (!m) return null; var paid = 0;
    a.moves.forEach(function (x) { if (x && (x.type === 'payment' || x.type === 'credit') && Array.isArray(x.allocations) && !revOf(a, x.id)) x.allocations.forEach(function (al) { if (al && al.invoiceId === m.id) paid += (Number(al.cents) || 0) + (Number(al.discount) || 0); }); });
    return { reversed: revOf(a, m.id), paid: paid / 100, amount: (Number(m.cents) || 0) / 100, supplierId: m.supplierId, supplier: a.suppliers[m.supplierId] ? a.suppliers[m.supplierId].name : '' };
  }
  function supMoves(id) { var a = acctRaw(); return a ? a.moves.filter(function (x) { return x && String(x.supplierId) === String(id); }).length : 0; }
  /* R93 (Nova): the purchase price typed on a RECEIVED invoice (approved with the receipt) is the item's catalog purchase price from then on */
  function pcostRec(k) { var m = J(PCOST, {}), r = m && typeof m === 'object' && !Array.isArray(m) ? m[String(k)] : null; return r && Number(r.cost) > 0 ? r : null; }
  function pcostOf(k) { var r = pcostRec(k); return r ? Number(r.cost) : null; }
  /* R95 (Nova): history that told a wrong «before». A purchase-price line whose «قبل» is not an ACTUAL earlier purchase price (the selling price that used to be written there) is never rewritten or deleted: a correction line is APPENDED that points at the old line (its time) and shows the right «before» (an earlier real purchase price, or «غير مسجّل»); the log marks the old line with the correction. By = the system, when = the moment it ran, why = what was wrong. Idempotent. */
  var PFIX = 'fix:';
  function fxMap() { var m = {}, L = J(AK, []); (Array.isArray(L) ? L : []).forEach(function (r) { if (r && r.kind === 'pcostfix' && String(r.note || '').indexOf(PFIX) === 0) { var p = String(r.note).slice(PFIX.length).split('|'); m[p[0]] = { ok: p[1] || '', by: r.by, at: r.at, why: r.why }; } }); return m; }
  function r2c(n) { return Math.round(Number(n) * 100) / 100; }
  function prodOf(k) { try { var S = w.novaStock, P = (w.NOVA_DEMO && w.NOVA_DEMO.products) || []; if (!S || !P.length) return undefined; return P.filter(function (x) { return x && S.keyOf(x) === k; })[0] || null; } catch (e) { return undefined; } }
  function rcptCostsBefore(k, t, inv) { var out = []; try { rcptRows().forEach(function (r) { if (!r || r.pending || (inv && String(r.invoice) === String(inv))) return; var rt = Date.parse(r.at) || 0; if (rt >= t) return; (r.lines || []).forEach(function (l) { if (!l || String(l.key) !== String(k)) return; var c = Number(l.invoiceCost != null ? l.invoiceCost : l.cost); if (c > 0) out.push({ t: rt, c: r2c(c), cx: !!r.cancelled }); }); }); } catch (e) { out = []; } return out; }
  function pcostScan() {
    /* a «before» is TRUE when it matches an actual earlier purchase price (an earlier logged purchase price, a cost on an earlier received invoice, a recorded «prev», the product's own purchase price). It is FALSE when an actual earlier purchase price is known and differs, or when it equals the item's SELLING price. Anything else cannot be judged and is left alone. */
    var L = J(AK, []); if (!Array.isArray(L) || !L.length) return 0;
    var fixed = fxMap(), pcs = L.filter(function (r) { return r && r.kind === 'pcost' && r.key; }).sort(function (a, b) { return (Date.parse(a.at) || 0) - (Date.parse(b.at) || 0); }), toBy = {}, add = [], rec = J(PCOST, {}); if (!rec || typeof rec !== 'object') rec = {};
    pcs.forEach(function (r) {
      var m = /«([^»]*)»[^«»]*«([^»]*)»/.exec(String(r.chg || '')); if (!m) return;
      var from = String(m[1]).trim(), to = Number(String(m[2]).trim()), k = String(r.key), t = Date.parse(r.at) || 0, fn = Number(from), prior = toBy[k] || (toBy[k] = []);
      if (/^\d+(\.\d+)?$/.test(from) && !fixed[r.at]) {
        var inv = String(r.why || '').replace(/^(?:استلام فاتورة|received invoice)\s*/i, ''), fr = r2c(fn), rc = rcptCostsBefore(k, t, inv), ev0 = prior.map(function (x) { return x.v; }).concat(rc.map(function (x) { return x.c; }));
        var rk = rec[k]; if (rk && Number(rk.prev) > 0) ev0.push(r2c(rk.prev));
        var pr = prodOf(k), pc = pr && (Number(pr.purchasePrice) > 0 ? Number(pr.purchasePrice) : Number(pr.cost) > 0 ? Number(pr.cost) : 0); if (pc) ev0.push(r2c(pc));
        var okEv = ev0.some(function (v) { return Math.abs(v - fr) < 0.005; });
        if (!okEv) {
          var known = prior.length ? prior[prior.length - 1].v : (rc.filter(function (x) { return !x.cx; }).sort(function (a, b) { return a.t - b.t; }).slice(-1)[0] || {}).c;
          if (known == null) { known = undefined; }
          if (known != null) add.push({ r: r, ok: known.toFixed(2) });
          else if (pr === undefined) { /* the catalog is not loaded yet: judged at the next opening of the log */ }
          else if (pr && Math.abs(r2c(pr.price) - fr) < 0.005) add.push({ r: r, ok: T('غير مسجّل', 'Not recorded') });
        }
      }
      if (isFinite(to)) prior.push({ t: t, v: r2c(to) });
    });
    add.forEach(function (x) {
      var r = x.r, was = String((/«([^»]*)»/.exec(r.chg) || [])[1]);
      ev('pcostfix', { item: r.ref || '', key: String(r.key), by: T('النظام (تصحيح تلقائي)', 'System (automatic correction)'), apx: { n: '', u: false }, note: PFIX + r.at + '|' + x.ok,
        why: T('السطر القديم بتاريخ ' + fmtAt(r.at) + ' كتب «قبل» = ' + was + ' وده مش سعر شراء سابق فعلي. السطر القديم اتساب زي ما هو ومتعلّم.', 'The old line of ' + fmtAt(r.at) + ' showed a «before» (' + was + ') that was not an actual earlier purchase price. The old line is kept and marked.'),
        chg: T('تصحيح سطر سعر الشراء بتاريخ ' + fmtAt(r.at) + ': «قبل» الصح = «' + x.ok + '» (مش «' + was + '»)', 'Correction of the purchase-price line of ' + fmtAt(r.at) + ': the right «before» = «' + x.ok + '»') });
    });
    return add.length;
  }
  setTimeout(function () { try { pcostScan(); } catch (e) { /* the history marks itself at the next opening of the log */ } }, 3000);
  function lastBuy(k, exceptInv) { /* the cost typed on the most recent NOT cancelled received invoice for this item (an actual purchase price), else null */
    var best = null, bt = -1;
    try { rcptRows().forEach(function (r) { if (!r || r.cancelled || r.pending || (exceptInv && String(r.invoice) === String(exceptInv))) return; var t = Date.parse(r.at) || 0; (r.lines || []).forEach(function (l) { if (!l || String(l.key) !== String(k)) return; var c = Number(l.invoiceCost != null ? l.invoiceCost : l.cost); if (c > 0 && t >= bt) { bt = t; best = Math.round(c * 100) / 100; } }); }); } catch (e) { best = null; }
    return best;
  }
  function pcostSet(o) {
    o = o || {}; var k = String(o.key || ''), c = Math.round((Number(o.cost) || 0) * 100) / 100; if (!k || !(c > 0) || c > 100000) return false;
    var m = J(PCOST, {}); if (!m || typeof m !== 'object' || Array.isArray(m)) m = {};
    var pr = m[k], cur = pr && Number(pr.cost) > 0 ? Number(pr.cost) : (o.base != null && Number(o.base) > 0 ? Math.round(Number(o.base) * 100) / 100 : lastBuy(k, o.invoice)); /* R94 (Nova): «before» is always an ACTUAL earlier purchase price (an approved entry, the product's own purchase price, or the cost on the last received invoice) — the selling price is never a «before»; none → null = «غير مسجّل» */
    if (cur != null && Math.abs(cur - c) < 0.005) return false;
    var ap = o.ap && o.ap.n ? { n: String(o.ap.n), u: !!o.ap.u } : apNow('receiving'), by = String(o.by || who()), inv = String(o.invoice || '');
    var rec = { cost: c, prev: cur, by: by, ap: ap.n, unv: !!ap.u, at: new Date().toISOString(), name: o.name || '', src: 'receive', invoice: inv }; m[k] = rec;
    if (o.code && String(o.code) !== k) m[String(o.code)] = rec;
    try { localStorage.setItem(PCOST, JSON.stringify(m)); } catch (e) { return false; }
    ev('pcost', { item: o.name || k, key: k, scope: 'receiving', apx: ap, by: by, from: cur == null ? T('غير مسجّل', 'Not recorded') : cur.toFixed(2), to: c.toFixed(2), field: T('سعر الشراء (الكتالوج)', 'Purchase price (catalog)'), why: inv ? T('استلام فاتورة ' + inv, 'received invoice ' + inv) : '' });
    return true;
  }
  KIND.crnote = ['إشعار دائن مورد (تالف/مرتجع)', 'Supplier credit note']; KIND.rcvcancel = ['إلغاء فاتورة استلام', 'Received invoice cancelled']; KIND.fresh = ['اعتماد طازج لحركة حساسة', 'Fresh approval for a sensitive action'];
  var RCPT = 'nova-rx-receipts-v1';
  function rcptRows() { try { var RO = w.NovaReceiptOperations, a = JSON.parse((RO && RO.readRaw ? RO.readRaw(localStorage, RCPT) : localStorage.getItem(RCPT)) || '[]'); return Array.isArray(a) ? a : []; } catch (e) { return []; } }
  function rcptName(l) { try { return String(w.novaDispName ? w.novaDispName(l.name) : l.name) || l.code; } catch (e) { return l.name || l.code; } }
  function rawLotQty(k, lot, ex) { try { var RO = w.NovaReceiptOperations, a = JSON.parse((RO && RO.readRaw ? RO.readRaw(localStorage, 'nova-rx-lots-v1') : localStorage.getItem('nova-rx-lots-v1')) || '[]'); return (Array.isArray(a) ? a : []).filter(function (x) { return x && x.key === k && x.lot === lot && x.expiry === ex; }).reduce(function (t, x) { return t + (Number(x.qty) || 0); }, 0); } catch (e) { return 0; } }
  function soldSince(key, since) { /* R91: boxes of this item sold AFTER the invoice came in (net of returns). A balance that was already negative before the invoice is NOT «sold from the invoice». */
    var S = w.novaStock, tot = 0, sales = [];
    try { sales = w.novaSales.list(); } catch (e) {}
    sales.forEach(function (s) {
      var t = Date.parse(s && s.at); if (!(t >= since) || !Array.isArray(s.lines)) return;
      var rq = {}; try { rq = w.novaSales.returnedQty(s.id) || {}; } catch (e) {}
      s.lines.forEach(function (l, i) {
        if (!l || S.keyOf(l) !== key) return;
        var net = (Number(l.qty) || 0) - (Number(rq[i]) || 0); if (!(net > 0)) return;
        var f = Number(l.unitFactor) > 0 ? Number(l.unitFactor) : 1;
        tot += f > 1 ? net / f : (S.boxQty(Object.assign({}, l, { qty: net })) || net);
      });
    });
    return Math.round(tot * 1e6) / 1e6;
  }
  function cancelCheck(r) { /* the stock check that does not need an approval: a part SOLD AFTER the receipt stops the cancel and names the item + the sold quantity (R91: sold-after-receipt, not «missing from a negative balance») */
    var S = w.novaStock, RO = w.NovaReceiptOperations, L = RO.effectiveLines(r), bad = [], since = Date.parse(r.at) || 0, rem = {};
    L.forEach(function (l) {
      if (!(l.qty > 0)) return;
      var row = (S.lots(l.key) || []).filter(function (x) { return x.lot === l.lot && x.expiry === l.expiry; })[0], have = row ? Number(row.onHand) || 0 : 0, gone = Math.max(0, l.qty - have), out = Math.max(0, l.qty - rawLotQty(l.key, l.lot, l.expiry)), sold = out, left = Math.max(0, gone - out);
      if (left > 0.0001) { if (rem[l.key] === undefined) rem[l.key] = soldSince(l.key, since); var d = Math.min(left, rem[l.key]); rem[l.key] -= d; sold += d; }
      var verb = out > 0 && sold === out ? 'اتسحب' : 'اتباع';
      var shown = Math.round(sold * 100) / 100;
      if (sold > 0.0001) bad.push(T('«' + rcptName(l) + '»: ' + verb + ' منه ' + shown + ' علبة بعد الاستلام (من ' + l.qty + ' علبة في الفاتورة دي)', '«' + rcptName(l) + '»: ' + shown + ' box(es) were sold after this invoice came in (of ' + l.qty + ')'));
      else if ((S.holds() || []).some(function (h) { return h.key === l.key; })) bad.push(T('«' + rcptName(l) + '»: محجوز في فاتورة بيع مفتوحة', '«' + rcptName(l) + '»: reserved in an open sale'));
    });
    return bad;
  }
  function cancelReceipt(o) { // o = {id, reason} → Promise<{ok, code, msg, ...}>
    o = o || {}; var RO = w.NovaReceiptOperations, S = w.novaStock, C = w.novaCatalogApi;
    var fail = function (code, msg) { return Promise.resolve({ ok: false, code: code, msg: msg }); };
    if (!RO || !S || !C) return fail('unavailable', T('خدمة الإلغاء لسه ما اتحمّلتش. أعد تحميل الصفحة.', 'The cancel service is not loaded yet. Reload the page.'));
    var r = rcptRows().filter(function (x) { return x && x.id === o.id; })[0];
    if (!r || r.pending) return fail('missing', T('الفاتورة مش موجودة أو لسه ما اتكمّلتش.', 'The invoice is missing or not completed yet.'));
    if (r.cancelled) return fail('twice', T('الفاتورة دي ملغية قبل كده (' + (r.cancelled.by || '') + ' — ' + (r.cancelled.reason || '') + ').', 'This invoice was already cancelled.'));
    var why = String(o.reason || '').trim(); if (why.length < 3) return fail('reason', T('اكتب سبب الإلغاء (3 حروف على الأقل).', 'Write the reason (at least 3 characters).'));
    if (!shiftOk()) return fail('shift', T('مفيش وردية مفتوحة باسم الكاشير: افتح الوردية الأول وبعدين نفّذ الحركة (طلب أو استلام أو تعديل مخزون).', 'No open shift with the cashier name: open the shift first.'));
    var im0 = invMoveOf(r.id); if (im0 && !im0.reversed && im0.paid > 0.004) return fail('paid', T('الإلغاء اتوقف — اتسدد من الفاتورة دي ' + im0.paid.toFixed(2) + ' ج.م لـ«' + (im0.supplier || r.supplier) + '». اعكس السداد من حسابات الموردين الأول وبعدين ألغي الفاتورة.', 'Cancel stopped — part of this invoice was already paid to the supplier. Reverse the payment in the supplier accounts first.'));
    var bad = cancelCheck(r); if (bad.length) return fail('sold', T('الإلغاء اتوقف — جزء من الفاتورة اتباع:\n', 'Cancel stopped — part of the invoice was sold:\n') + bad.join('\n'));
    var L = RO.effectiveLines(r), tot = L.reduce(function (a, l) { return a + (Number(l.qty) || 0); }, 0);
    return act63({ scope: 'receiving', fresh: true, title: T('اعتماد طازج لإلغاء فاتورة استلام', 'Fresh approval to cancel a received invoice'), msg: T('إلغاء فاتورة ' + r.invoice + ' من ' + r.supplier + ' (' + L.length + ' صنف · ' + tot + ' علبة): المخزون وسعر البيع هيرجعوا لما قبل الفاتورة.\nالسبب: ' + why, 'Cancel invoice ' + r.invoice + ' from ' + r.supplier + ': stock and selling prices go back.\nReason: ' + why) }).then(function (a) {
      if (!a) return { ok: false, code: 'cancelled', msg: T('الإلغاء ما اتمّش (الاعتماد اتلغى).', 'Not cancelled (approval declined).') };
      return S.withLock(function () {
        var cur = rcptRows().filter(function (x) { return x && x.id === o.id; })[0];
        if (!cur || cur.cancelled) return { ok: false, code: 'twice', msg: T('الفاتورة دي ملغية قبل كده.', 'Already cancelled.') };
        var b2 = cancelCheck(cur); if (b2.length) return { ok: false, code: 'sold', msg: T('الإلغاء اتوقف — جزء من الفاتورة اتباع:\n', 'Cancel stopped — part was sold:\n') + b2.join('\n') };
        var lines = RO.effectiveLines(cur), ap = a.ap, by = who();
        try {
          RO.correct(localStorage, { id: S.newKey(), receiptId: cur.id, version: (cur.corrections || []).length, quantities: lines.map(function () { return 0; }), reason: T('إلغاء الفاتورة: ', 'Invoice cancelled: ') + why },
            { actor: { id: 'ap:' + ap.n, name: ap.n }, allowed: true, available: function (k, lot, ex) { return rawLotQty(k, lot, ex); }, hasHold: function (k) { return (S.holds() || []).some(function (h) { return h.key === k; }); } });
        } catch (e) { return { ok: false, code: String(e && (e.code || e.message) || 'fail'), msg: T('تعذر الإلغاء (' + String(e && (e.code || e.message)) + '). الأرقام ما اتغيرتش.', 'Could not cancel. Nothing changed.') }; }
        var rows = rcptRows(), rr = rows.filter(function (x) { return x && x.id === o.id; })[0];
        rr.cancelled = { at: new Date().toISOString(), by: by, ap: ap.n, unv: !!ap.u, reason: why };
        var sb = null; /* R93: the supplier's balance (and the total owed) goes back to what it was before the receipt */
        try {
          var im = invMoveOf(rr.id);
          if (im && !im.reversed) { var AC = w.NovaSupplierAccounts.createSupplierAccounts(localStorage, ACCT), b0 = AC.balance(im.supplierId); AC.reverse(rr.id, T('إلغاء فاتورة استلام ', 'Received invoice cancelled ') + rr.invoice + ': ' + why); sb = { amount: im.amount, supplier: im.supplier || rr.supplier, before: b0, after: AC.balance(im.supplierId) }; rr.cancelled.supBack = im.amount; rr.cancelled.supName = sb.supplier; }
        } catch (e) { sb = { error: String(e && (e.code || e.message) || 'fail') }; }
        try { localStorage.setItem(RCPT, JSON.stringify(rows)); } catch (e) { return { ok: false, code: 'save', msg: T('تعذر حفظ حالة الإلغاء.', 'Could not save the state.') }; }
        var back = [], kept = [], prods = (w.NOVA_DEMO && w.NOVA_DEMO.products) || [];
        (rr.pc || []).forEach(function (c) {
          var p = prods.filter(function (x) { return x && S.keyOf(x) === c.key; })[0]; if (!p) return;
          if (Math.abs((Number(p.price) || 0) - Number(c.to)) < 0.005) { try { __nxEdit('إلغاء استلام فاتورة ' + rr.invoice); var u = C.updateItem(p.barcode || c.key, { price: Number(c.from) }); if (u && u.ok) { back.push(c.name + ': ' + Number(c.to).toFixed(2) + ' ← ' + Number(c.from).toFixed(2)); ev('price', { item: p.name, key: c.key, from: Number(c.to).toFixed(2), to: Number(c.from).toFixed(2), field: T('سعر البيع', 'Selling price'), why: T('إلغاء استلام فاتورة ' + rr.invoice, 'cancel of invoice ' + rr.invoice), scope: 'products', apx: ap }); } else kept.push(c.name); } catch (e) { kept.push(c.name); } }
          else kept.push(c.name);
        });
        ev('rcvcancel', { item: T('إلغاء فاتورة استلام ', 'Cancelled invoice ') + rr.invoice + (rr.supplier ? ' — ' + rr.supplier : ''), chg: lines.length + T(' بند · ', ' lines · ') + tot + T(' علبة رجعت من المخزون', ' boxes back out of stock') + (sb && sb.amount != null ? T(' · رصيد المورد اتخصم منه قيمة الفاتورة (المبلغ في عمود المبلغ)', ' · supplier balance reduced by the invoice amount (see the amount column)') : sb && sb.error ? T(' · رصيد المورد ما اتعدلش (' + sb.error + ')', ' · supplier balance NOT changed') : ''), why: why, scope: 'receiving', apx: ap, amount: sb && sb.amount != null ? sb.amount : undefined });
        return { ok: true, id: rr.id, invoice: rr.invoice, lines: lines.length, boxes: tot, back: back, kept: kept, by: by, ap: ap.n, supBack: sb && sb.amount != null ? sb.amount : null, msg: T('اتلغت فاتورة ' + rr.invoice + ' — المخزون رجع لما قبلها' + (back.length ? ' وسعر البيع (' + back.length + ')' : '') + (sb && sb.amount != null ? ' ورصيد المورد «' + sb.supplier + '» اتخصم منه ' + sb.amount.toFixed(2) + ' ج.م' : sb && sb.error ? ' (رصيد المورد ما اتعدلش: ' + sb.error + ')' : '') + (kept.length ? ' (سعر بيع اتغيّر بعد الفاتورة ومرجعش: ' + kept.join('، ') + ')' : ''), 'Invoice cancelled — stock is back') };
      });
    });
  }
  function __nxEdit(why) { try { w.__nxK.allowEdit(why, true); } catch (e) {} }
  Object.assign(w.__nxK, { pcostOf: pcostOf, pcostSet: pcostSet });
  /* R99 (Nova c): a draft credit note (damaged / expired / returned boxes at receipt) posts to the supplier balance ONLY after the owner's fresh approval here — never automatically */
  var CDK = 'novaSupplierCreditDraftsV1';
  function creditDrafts() { var x = J(CDK, []); return Array.isArray(x) ? x : []; }
  function creditDecide(o) { // o = {id, decision:'approve'|'reject'}
    o = o || {}; var all = creditDrafts(), d = all.filter(function (x) { return x && x.id === o.id; })[0], ok2 = o.decision === 'approve';
    var fail = function (code, msg) { return Promise.resolve({ ok: false, code: code, msg: msg }); };
    if (!d) return fail('missing', T('مسودة الإشعار الدائن مش موجودة.', 'The draft credit note is missing.'));
    if (d.status !== 'draft') return fail('done', T('المسودة دي اتقرّرت قبل كده (' + d.status + ').', 'Already decided.'));
    var im = invMoveOf(d.receiptId); if (ok2 && (!im || im.reversed)) return fail('noinv', T('فاتورة المورد على الحساب مش موجودة أو اتعكست — مفيش حاجة تتخصم منها.', 'The supplier invoice is not on the account.'));
    return act63({ scope: 'purch', fresh: true, title: ok2 ? T('اعتماد إشعار دائن للمورد', 'Approve supplier credit note') : T('رفض إشعار دائن للمورد', 'Reject supplier credit note'), msg: '«' + d.supplier + '» · ' + d.invoice + '\n' + d.items.map(function (x) { return x.name + ' × ' + x.qty; }).join('، ') + '\n' + (ok2 ? T('هيتخصم من رصيد المورد: ', 'Will reduce the balance by: ') : T('مش هيتخصم: ', 'Will not be deducted: ')) + Number(d.amount).toFixed(2) + T(' ج.م', ' EGP'), label: ok2 ? T('اعتمد الإشعار', 'Approve') : T('ارفض الإشعار', 'Reject'), noWhy: true }).then(function (a) {
      if (!a) return { ok: false, code: 'declined', msg: T('ما اتقرّرش: الاعتماد اتلغى.', 'Not decided: approval declined.') };
      var rows = creditDrafts(), cur = rows.filter(function (x) { return x && x.id === o.id; })[0]; if (!cur || cur.status !== 'draft') return { ok: false, code: 'done', msg: T('المسودة دي اتقرّرت قبل كده.', 'Already decided.') };
      var bal0 = null, bal1 = null;
      if (ok2) { try { var AC = w.NovaSupplierAccounts.createSupplierAccounts(localStorage, ACCT); bal0 = AC.balance(im.supplierId); AC.credit({ id: 'cn-' + cur.id, supplierId: im.supplierId, amount: cur.amount, ref: cur.invoice, reason: T('إشعار دائن معتمد — بضاعة تالفة/مرتجعة من فاتورة ', 'Approved credit note — damaged/returned goods on invoice ') + cur.invoice }); bal1 = AC.balance(im.supplierId); } catch (e) { return { ok: false, code: 'post', msg: T('تعذر تسجيل الإشعار على الحساب. المسودة زي ما هي.', 'Could not post. The draft is unchanged.') }; } }
      cur.status = ok2 ? 'approved' : 'rejected'; cur.decidedAt = new Date().toISOString(); cur.by = who(); cur.ap = a.ap.n; if (ok2) { cur.balBefore = bal0; cur.balAfter = bal1; }
      try { localStorage.setItem(CDK, JSON.stringify(rows)); } catch (e) { return { ok: false, code: 'save', msg: T('تعذر حفظ القرار.', 'Could not save.') }; }
      ev('crnote', { item: (ok2 ? T('اعتماد إشعار دائن ', 'Approved credit note ') : T('رفض إشعار دائن ', 'Rejected credit note ')) + cur.invoice + ' — ' + cur.supplier, apx: a.ap, to: Number(cur.amount).toFixed(2), field: T('إشعار دائن مورد', 'Supplier credit note') });
      return { ok: true, status: cur.status, amount: cur.amount, balBefore: bal0, balAfter: bal1, msg: ok2 ? T('اتعتمد الإشعار الدائن ' + Number(cur.amount).toFixed(2) + ' ج.م — رصيد المورد بقى ' + Number(bal1).toFixed(2), 'Credit note approved') : T('اترفضت المسودة — الرصيد زي ما هو.', 'Draft rejected.') };
    });
  }
  w.novaR90 = { removeSupplier: removeSupplier, reconcileSupplier: reconcileSupplier, newSupplier: newSupplier, costEntry: costEntry, creditDecide: creditDecide, cancelReceipt: cancelReceipt, cancelCheck: cancelCheck, shiftOk: shiftOk, fresh: function (o) { o = o || {}; o.fresh = true; return act63(o); } };

  /* ---------- styles ---------- */
  var css = ''
    + 'html.nx-blind [data-shift-sale],html.nx-blind [data-shift-row],html.nx-blind #novaShiftExpected,html.nx-blind #novaShiftFormula,html.nx-blind #novaShiftDiff,html.nx-blind #novaShiftLast,html.nx-blind #novaShiftNoteReq,html.nx-blind #novaShiftNoteErr,html.nx-blind #novaShiftPrint,html.nx-blind #novaShiftPrintAfter,html.nx-blind #novaDayReportModal,html.nx-blind .nx-sum .row.sh-o + .row.sh-o,html.nx-blind .nx-blindhide{display:none!important}'
    + 'html.nx-gating #novaPageView{display:none!important}'
    + 'html.nx-locked #novaPurFrame,html.nx-locked #novaPageView{visibility:hidden!important}'
    + '#novaDlvView.nx-dlv-blind .dlv-rail>:not(.dlv-kpis):not(.dlv-filters):not(#nxDlvUnlock),#novaDlvView.nx-dlv-blind #nxDlvSess{display:none!important}'
    + '#novaDlvView.nx-dlv-blind .dlv-job-top>b,#novaDlvView.nx-dlv-blind .dlv-job-meta>a,#novaDlvView.nx-dlv-blind .dlv-job-meta>span:not(:first-child),#novaDlvView.nx-dlv-blind .dlv-job-sub,#novaDlvView.nx-dlv-blind .dlv-job-money,#novaDlvView.nx-dlv-blind .dlv-job-acts{display:none!important}#novaDlvView.nx-dlv-blind .dlv-job-top::before{content:"طلب توصيل";font-weight:800}'
    + 'html.nova-pur-open.nx-chip-pur #novaPurFrame{height:calc(100% - 72px)!important}'
    + 'html.nova-pur-open body .nova-nav>#novaWaBtn:not(#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a){display:none!important}' /* R113 (Nova 4): over the orders screen the only WhatsApp control is the supplier button — the top tab is not shown there */
    + 'html.nx-chip-pur #nxScopeChip .nx-sc-t,html.nx-chip-pur #nxScopeChip .nx-sc-n{display:none!important}html.nx-chip-pur #nxScopeChip>span:first-child{font-size:0}html.nx-chip-pur #nxScopeChip>span:first-child b{font-size:14px;white-space:nowrap}html.nx-chip-pur #nxScopeChip>span:first-child{min-width:max-content}' /* R112 (fan-boy 9): over the orders screen the approval chip is just «هاني + قفل» — no live seconds, no scope label (the 10-minute lock itself is unchanged) */
    + 'html.nova-pur-open.nx-chip-pur body::after{content:"";position:fixed;left:0;right:0;bottom:0;height:72px;background:#f4f5f7;border-top:1px solid #e1e5ea;z-index:8999}'
    + '#nxScopeChip{position:fixed;left:14px;bottom:10px;z-index:9000;display:flex;align-items:center;gap:10px;padding:4px 6px 4px 12px;background:#fff;border:1px solid #b2bcc7;border-radius:12px;box-shadow:0 4px 14px rgba(16,24,40,.14);font:600 14px/1.3 Cairo,sans-serif;color:#1f2937}'
    + '#nxScopeChip.nx-sc-low{border-color:#d9a441;background:#fff8e6}#nxScopeChip.nx-sc-low{z-index:100002!important}#nxScopeChip .nx-sc-renew{background:#1b6e3c!important;color:#fff!important;border-color:#1b6e3c!important}'
    + '#nxScopeChip b{font-weight:800}#nxScopeChip i{font-style:normal;color:#8a4b00;font-weight:700}#nxScopeChip .nx-sc-n{padding:2px 10px;border-radius:999px;background:#eef2f7;font-weight:700}#nxScopeChip .nx-sc-w{font-weight:700;color:#7a3b00}'
    + '#nxScopeChip .nx-sc-t[data-nx-mins]{min-width:7.4em;direction:inherit}#nxScopeChip .nx-sc-t,#nx-ap-t,#nxAp [data-nx-left]{font-variant-numeric:tabular-nums;min-width:6.4em;text-align:center;direction:ltr;unicode-bidi:isolate;white-space:nowrap}'
    + '#nxScopeChip button{min-height:44px;min-width:56px;padding:0 12px;border:1px solid #dde2e8;border-radius:10px;background:#fff;color:#1d1d1f;font:700 14px Cairo,sans-serif;cursor:pointer}'
    + '.nx-su{display:flex;flex-direction:column;gap:8px;padding:10px 12px;margin:6px 0 10px;border:1px dashed #9aa5b1;border-radius:10px;background:#f6f8fa;color:#1f2937;font-size:14px;line-height:1.5}'
    + '.nx-su button{align-self:flex-start;min-height:44px}'
    + '.nx-sm-note{padding:6px 0;color:#374151;font-size:14px}'
    + '.nx-al-ap{display:block;color:#5c3500;font-size:14px;font-weight:600}'
    + '#nxActLog .nx-al-ap{color:#ffd79a}'
    + 'html body #nxActLog td:nth-child(4) small.nx-al-long:not(#a#a#a#a#a#a#a#a#a#a#a#a#a#a){margin-inline-start:0!important;display:block!important;white-space:pre-wrap!important;overflow:visible!important;text-overflow:clip!important;max-height:none!important;height:auto!important;overflow-wrap:anywhere;word-break:normal;line-height:1.6!important;margin-top:4px}' /* R209 4: the whole reason / note is readable in the log row: every line kept, the cell grows with the text */
    + '#nxActLog del,.nx-al-ap del,.nx-al-del{text-decoration:line-through!important;text-decoration-thickness:2px!important;text-decoration-color:#ff6b5e!important;opacity:.8}.nx-al-fix{display:inline-block;padding:0 8px;border-radius:999px;background:#7a2d1f;color:#fff;font-weight:800;font-size:12.5px;margin-inline:4px}'
    + '.nx-rc-ap{font-size:12px;font-weight:600}'
    + '.nx-miss{color:#8f1d1d;font-weight:700;font-size:12.5px}'
    + '#nxCustLine{position:relative}'
    + '#nxCashier{position:absolute;inset-inline-start:50%;top:50%;transform:translate(-50%,-50%);font:600 14px/1.2 Cairo,sans-serif;color:#1f2937;background:#eef2f7;border-radius:999px;padding:4px 12px;pointer-events:none;white-space:nowrap;max-width:30%;overflow:hidden;text-overflow:ellipsis}'
    + '#nxCashier.nx-none{background:#fdecec;color:#7a1f1f}'
    + 'html[dir=rtl] #nxCashier{transform:translate(50%,-50%)}'
    + '#nxCustLine .ncc-debt.nx-over{background:#fde2e2!important;color:#8f1d1d!important;font-weight:700}'
    + '#nxCustLine .ncc-debt.nx-nolim{background:#fff4d6!important;color:#6b4a00!important}'
    + '.ux-cpick-d.nx-nolim{background:#fff4d6!important;color:#6b4a00!important}'
    + '.suggestion-item .nx-stk{display:flex;flex-direction:column;align-items:flex-end;gap:1px;line-height:1.25;margin-top:2px}'
    + '.suggestion-item .nx-stk b{font-size:14px;font-weight:700;color:#14532d}'
    + '.suggestion-item .nx-stk small{font-size:12.5px;color:#374151}'
    + '.suggestion-item .nx-stk[data-s=near] .nx-stk-e{color:#8a4b00;background:#fff1cc;border-radius:6px;padding:0 6px;font-weight:700}'
    + '.suggestion-item .nx-stk[data-s=zero] b{color:#7a1f1f}'
    + '.suggestion-item .nx-stk .nx-stk-x{color:#8f1d1d}'
    + '.suggestion-item .nx-stk[data-s=blocked] b{color:#fff;background:#b42318;border-radius:6px;padding:1px 8px}'
    + '.suggestion-item.nx-blocked{opacity:.62;cursor:not-allowed}'
    + '.nx-dbadge{display:block;font-size:12.5px;font-weight:700;color:#8a4b00;line-height:1.3;white-space:normal!important;overflow:visible!important;text-overflow:clip!important;max-width:none!important}'
    + '.nx-dbadge.nx-debt{color:#8f1d1d}'
    + '.nx-cashier{display:block;font-size:12.5px;color:#374151;line-height:1.3;white-space:normal!important;overflow:visible!important;text-overflow:clip!important}'
    + '#novaSaleDone .nsd-x{display:flex;flex-direction:column;gap:1px;margin-top:2px;font-size:13px;line-height:1.3}'
    + '#novaSaleDone .nsd-disc{font-weight:700;color:#8a4b00}#novaSaleDone .nsd-debt b{font-weight:800}#novaSaleDone .nsd-by{opacity:.85}'
    + '#nxQtyAsk{position:fixed;inset:0;z-index:100000;background:#0b0e12;display:flex;align-items:center;justify-content:center;padding:16px}#nxActLog{position:fixed;inset:0;z-index:100000;background:#0b0e12;display:flex;align-items:center;justify-content:center;padding:16px}'
    + '#nxQtyAsk .nx-qa-card,#nxActLog .nx-al-card{background:#1b2027;color:#e8eef3;border:1px solid #343b44;border-radius:12px;padding:18px;width:100%;max-width:440px;max-height:90vh;overflow:auto}'
    + '#nxActLog .nx-al-card{max-width:860px}'
    + '#nxQtyAsk h3,#nxActLog h3{margin:0 0 8px;font-size:18px}'
    + '#nxQtyAsk .nx-qa-msg,#nxActLog .nx-al-sub{margin:0 0 10px;font-size:14px;line-height:1.6;color:#c6d0da}'
    + '#nxQtyAsk dl{display:grid;grid-template-columns:auto 1fr;gap:6px 14px;margin:0 0 14px;font-size:15px}#nxQtyAsk dt{color:#9eacb9}#nxQtyAsk dd{margin:0;font-weight:700}'
    + '#nxQtyAsk .nx-qa-btns{display:flex;gap:8px}#nxQtyAsk .nx-qa-btns button{flex:1;min-height:44px;font-size:16px}'
    + '#nxActLog table{width:100%;border-collapse:collapse;font-size:14px}#nxActLog th,#nxActLog td{padding:6px 8px;text-align:start;border-bottom:1px solid #343b44;vertical-align:top}#nxActLog th{color:#9eacb9;font-weight:600}'
    + '#nxActLog .nx-al-x{margin-top:12px;min-height:44px}'
    + '#nxActLog .nx-al-undo{display:flex;gap:12px;align-items:center;justify-content:space-between;margin:0 0 10px;padding:8px 12px;border:1px solid #c9a54a;border-radius:10px;font-size:14px}#nxActLog .nx-al-undo button{min-height:44px}';
  css += CSS34 + CSS35; var st = d.createElement('style'); st.id = 'nxOwnerCtlCss'; st.textContent = css; d.head.appendChild(st);
})();
/* R66 (Nova 7): an old build never serves silently. A new version is detected by asking the network for the page itself (the service worker is bypassed with a query), on load, every 5 minutes and when the tab returns.
   Empty invoice + nothing open → the update applies by itself ONCE per version (shell caches cleared, one reload). Otherwise the calm bar stays on screen until «حدّث» is pressed (nothing removes it). */
(function () {
  var w = window, d = document; if (w.__nxUpd) return; w.__nxUpd = { pending: false, auto: 0 };
  var T = function (a, e) { try { return (d.documentElement.lang || '').indexOf('en') === 0 ? e : a; } catch (x) { return a; } };
  function idle() {
    try {
      if ((w.novaCartItems ? w.novaCartItems() : []).length) return false;
      var s = d.getElementById('mainSearchInput'); if (s && String(s.value || '').trim()) return false;
      var q = d.querySelectorAll('[role="dialog"],[aria-modal="true"],.nova-ic-dialog,#novaStockCountOverlay,[id*="CountOverlay"]');
      for (var i = 0; i < q.length; i++) if (q[i].getClientRects().length && w.getComputedStyle(q[i]).visibility !== 'hidden') return false;
    } catch (e) { return false; }
    return true;
  }
  function apply() {
    var go = function () { try { w.location.reload(); } catch (e) {} };
    try { if (w.caches && w.caches.keys) { w.caches.keys().then(function (ks) { return Promise.all(ks.filter(function (k) { return k.indexOf('nova-rx-shell-') === 0; }).map(function (k) { return w.caches.delete(k); })); }).then(go, go); return; } } catch (e) {}
    go();
  }
  function bar() {
    var b = d.getElementById('novaUpdBar');
    if (!b) { b = d.createElement('div'); b.id = 'novaUpdBar'; b.setAttribute('role', 'status'); b.innerHTML = '<span>' + T('فيه نسخة جديدة', 'A new version is ready') + '</span><button type="button">' + T('حدّث', 'Update') + '</button>'; (d.body || d.documentElement).appendChild(b); }
    var bt = b.querySelector('button'); if (bt && !bt.__nxU) { var nb = bt.cloneNode(true); nb.__nxU = 1; nb.addEventListener('click', function (e) { e.currentTarget.disabled = true; e.currentTarget.textContent = '…'; apply(); }); bt.parentNode.replaceChild(nb, bt); }
  }
  function keep() { if (w.__nxUpd.pending && !d.getElementById('novaUpdBar')) bar(); }
  function check() {
    if (!w.fetch || w.__nxGuard) return; /* R132: app/612 owns the update flow (prepare in the background, then one quick reload) */
    if (!w.__nxNewer) return;
    w.__nxNewer().then(function (sg) {
      if (sg === null) return; if (!sg) { w.__nxUpd.pending = false; return; }
      var sig = sg, done = '';       try { done = sessionStorage.getItem('nx-upd-auto') || ''; } catch (e) {}
      w.__nxUpd.pending = true; w.__nxUpd.sig = sig;
      if (idle() && done !== sig) { try { sessionStorage.setItem('nx-upd-auto', sig); } catch (e) {} w.__nxUpd.auto++; apply(); return; }
      bar();
    }).catch(function () {});
  }
  setInterval(keep, 1500); setInterval(check, 5 * 60 * 1000);
  d.addEventListener('visibilitychange', function () { if (d.visibilityState === 'visible') check(); });
  if (w.navigator && w.navigator.serviceWorker) w.navigator.serviceWorker.addEventListener('controllerchange', function () { setTimeout(check, 400); });
  setTimeout(check, 3500);
  w.__nxUpd.check = check;
})();

/* R230: the English UI has no Arabic word left in the chrome: the build badge follows the language, and the top-bar «إعدادات» label (a CSS ::after in app/601) gets an English twin. */
(function () {
  var d = document, w = window;
  function en() { return (d.documentElement.lang || '').indexOf('en') === 0; }
  function badge() {
    var b = d.getElementById('nxBuild'); if (!b) return;
    var id = d.documentElement.getAttribute('data-nx-build') || '—', want = (en() ? 'Build ' : 'نسخة ') + id;
    if (b.textContent !== want) b.textContent = want;
  }
  var st = d.createElement('style'); st.id = 'nxEn230';
  st.textContent = 'html[lang=en] body .nova-nav .nova-top-tools .nova-tab-gear:not(#u0#u1#u2#u3#u4#u5#u6#u7#u8#u9#u10#u11#u12#u13#u14#u15)::after{content:"Settings"!important}'
    + 'html body .nova-nav .nova-top-tools .nova-tab-gear:not(#u0#u1#u2#u3#u4#u5#u6#u7#u8#u9#u10#u11#u12#u13#u14#u15#u16)::after{margin-inline-start:8px!important;padding-inline:2px}'; /* R231: the label had no room from the gear icon */
  (d.head || d.documentElement).appendChild(st);
  setInterval(badge, 500); badge();
})();
